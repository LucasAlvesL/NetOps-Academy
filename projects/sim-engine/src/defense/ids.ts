import {
  Ipv4,
  Ipv4Cidr,
  formatIpv4,
  inSubnet,
  isIpv4,
  parseCidr,
  parseIpv4,
} from '../addressing/ipv4';
import { SimError } from '../errors';
import { CapturedFrame, PortRef } from '../network';
import { EthernetFrame, Ipv4Packet, TcpFlags } from '../packets';
import { TimeMs } from '../scheduler';
import { Simulation } from '../simulation';

/**
 * A small Snort-style intrusion detection sensor. It watches frames from a network tap and
 * raises alerts for rules such as:
 *
 *   alert tcp any any -> 10.0.0.5 22 (msg:"SSH connection attempt"; flags:S; sid:1000001;)
 *   alert tcp any any -> any any (msg:"Port scan"; flags:S;
 *         detection_filter:track by_src, count 10, seconds 5; sid:1000002;)
 *
 * Supported: protocols ip/tcp/udp/icmp; addresses any, a.b.c.d, a.b.c.d/nn, optionally negated
 * with "!"; ports any, n, n:m, :m, n:; directions -> and <>; options msg, sid, flags (S A F R P,
 * "+" for "at least these"), content (text in the payload, case-insensitive with nocase),
 * detection_filter and threshold (type limit|threshold|both; track by_src|by_dst).
 * The sensor only detects: it never drops traffic.
 */
export interface IdsAlert {
  readonly time: TimeMs;
  readonly sid: number;
  readonly msg: string;
  readonly protocol: 'ip' | 'tcp' | 'udp' | 'icmp';
  readonly src: Ipv4;
  readonly srcPort: number | null;
  readonly dst: Ipv4;
  readonly dstPort: number | null;
}

interface AddressSpec {
  readonly net: Ipv4Cidr | null; // null = any
  readonly negated: boolean;
}

interface PortSpec {
  readonly low: number;
  readonly high: number;
}

interface RateSpec {
  readonly type: 'limit' | 'threshold' | 'both' | 'detection';
  readonly track: 'by_src' | 'by_dst';
  readonly count: number;
  readonly seconds: number;
}

export interface IdsRule {
  readonly sid: number;
  readonly msg: string;
  readonly protocol: 'ip' | 'tcp' | 'udp' | 'icmp';
  readonly text: string;
  readonly src: AddressSpec;
  readonly srcPort: PortSpec | null;
  readonly dst: AddressSpec;
  readonly dstPort: PortSpec | null;
  readonly bidirectional: boolean;
  readonly flags: { readonly set: string; readonly atLeast: boolean } | null;
  readonly content: { readonly text: string; readonly nocase: boolean } | null;
  readonly rate: RateSpec | null;
}

export const MAX_IDS_RULES = 50;
export const MAX_IDS_ALERTS = 500;

export class IdsSensor {
  private readonly ruleList: IdsRule[] = [];
  private readonly alertList: IdsAlert[] = [];
  private readonly seen = new WeakSet<EthernetFrame>();
  /** Event times per rule and tracked address, for rate options. */
  private readonly events = new Map<string, TimeMs[]>();
  private readonly fired = new Map<string, TimeMs[]>();
  private nextSid = 1_000_001;

  /** @param watch port references ("sw1:Fa0/3") or device ids ("r1"); empty = every link. */
  constructor(readonly watch: readonly string[] = []) {}

  get rules(): readonly IdsRule[] {
    return this.ruleList;
  }

  get alerts(): readonly IdsAlert[] {
    return this.alertList;
  }

  addRule(text: string): IdsRule {
    if (this.ruleList.length >= MAX_IDS_RULES) {
      throw new SimError('invalid-argument', `ERROR: at most ${MAX_IDS_RULES} rules`);
    }
    const rule = parseRule(text, this.nextSid);
    if (this.ruleList.some((r) => r.sid === rule.sid)) {
      throw new SimError('invalid-argument', `ERROR: duplicate sid ${rule.sid}`);
    }
    this.nextSid = Math.max(this.nextSid, rule.sid + 1);
    this.ruleList.push(rule);
    return rule;
  }

  removeRule(sid: number): boolean {
    const index = this.ruleList.findIndex((r) => r.sid === sid);
    if (index < 0) return false;
    this.ruleList.splice(index, 1);
    return true;
  }

  clearAlerts(): void {
    this.alertList.length = 0;
    this.events.clear();
    this.fired.clear();
  }

  /** Whether this sensor's tap sees a captured frame. */
  sees(entry: CapturedFrame): boolean {
    if (this.watch.length === 0) return true;
    return this.watch.some((w) => matchesRef(w, entry.from) || matchesRef(w, entry.to));
  }

  /** Feeds one captured frame (from the network tap). Each frame is inspected once. */
  inspect(entry: CapturedFrame): void {
    if (!this.sees(entry) || this.seen.has(entry.frame)) return;
    this.seen.add(entry.frame);
    const p = entry.frame.payload;
    if (p.kind !== 'ipv4') return;
    for (const rule of this.ruleList) {
      if (!ruleMatches(rule, p)) continue;
      if (!this.passesRate(rule, p, entry.time)) continue;
      const ports = transportPorts(p);
      this.alertList.push({
        time: entry.time,
        sid: rule.sid,
        msg: rule.msg,
        protocol: rule.protocol === 'ip' ? protocolOf(p) : rule.protocol,
        src: p.src,
        srcPort: ports?.src ?? null,
        dst: p.dst,
        dstPort: ports?.dst ?? null,
      });
      if (this.alertList.length > MAX_IDS_ALERTS) this.alertList.shift();
    }
  }

  private passesRate(rule: IdsRule, p: Ipv4Packet, now: TimeMs): boolean {
    const rate = rule.rate;
    if (!rate) return true;
    const key = `${rule.sid}|${rate.track === 'by_src' ? p.src : p.dst}`;
    const windowMs = rate.seconds * 1_000;
    const recent = (this.events.get(key) ?? []).filter((t) => now - t < windowMs);
    recent.push(now);
    this.events.set(key, recent);
    const firedRecent = (this.fired.get(key) ?? []).filter((t) => now - t < windowMs);
    let fire: boolean;
    switch (rate.type) {
      case 'detection': // alert on every event after `count` within the window
        fire = recent.length > rate.count;
        break;
      case 'limit': // alert on at most `count` events per window
        fire = firedRecent.length < rate.count;
        break;
      case 'threshold': // alert on every `count`-th event
        fire = recent.length % rate.count === 0;
        break;
      case 'both': // alert once per window, after `count` events
        fire = recent.length >= rate.count && firedRecent.length === 0;
        break;
    }
    if (fire) {
      firedRecent.push(now);
    }
    this.fired.set(key, firedRecent);
    return fire;
  }
}

/** Formats an alert like Snort's "fast" output. */
export function formatAlert(alert: IdsAlert): string {
  const endpoint = (ip: Ipv4, port: number | null): string =>
    port === null ? formatIpv4(ip) : `${formatIpv4(ip)}:${port}`;
  return `${(alert.time / 1000).toFixed(3)}s [**] [1:${alert.sid}:1] ${alert.msg} [**] {${alert.protocol.toUpperCase()}} ${endpoint(alert.src, alert.srcPort)} -> ${endpoint(alert.dst, alert.dstPort)}`;
}

function matchesRef(watch: string, ref: PortRef): boolean {
  return watch.includes(':') ? watch === `${ref.deviceId}:${ref.port}` : watch === ref.deviceId;
}

function protocolOf(p: Ipv4Packet): 'tcp' | 'udp' | 'icmp' {
  return p.payload.protocol;
}

function transportPorts(p: Ipv4Packet): { src: number; dst: number } | null {
  const t = p.payload;
  return t.protocol === 'icmp' ? null : { src: t.srcPort, dst: t.dstPort };
}

function ruleMatches(rule: IdsRule, p: Ipv4Packet): boolean {
  if (rule.protocol !== 'ip' && rule.protocol !== p.payload.protocol) return false;
  const ports = transportPorts(p);
  const forward = (s: Ipv4, sp: number | null, d: Ipv4, dp: number | null): boolean =>
    addressMatches(rule.src, s) &&
    portMatches(rule.srcPort, sp) &&
    addressMatches(rule.dst, d) &&
    portMatches(rule.dstPort, dp);
  const directionOk =
    forward(p.src, ports?.src ?? null, p.dst, ports?.dst ?? null) ||
    (rule.bidirectional && forward(p.dst, ports?.dst ?? null, p.src, ports?.src ?? null));
  if (!directionOk) return false;
  const t = p.payload;
  if (rule.flags) {
    if (t.protocol !== 'tcp') return false;
    const actual = flagLetters(t.flags);
    const wanted = rule.flags.set;
    const hasAll = [...wanted].every((c) => actual.includes(c));
    if (!hasAll || (!rule.flags.atLeast && actual.length !== wanted.length)) return false;
  }
  if (rule.content) {
    const data = payloadText(p);
    const haystack = rule.content.nocase ? data.toLowerCase() : data;
    const needle = rule.content.nocase ? rule.content.text.toLowerCase() : rule.content.text;
    if (!haystack.includes(needle)) return false;
  }
  return true;
}

function flagLetters(flags: TcpFlags): string {
  return `${flags.syn ? 'S' : ''}${flags.ack ? 'A' : ''}${flags.fin ? 'F' : ''}${flags.rst ? 'R' : ''}${flags.psh ? 'P' : ''}`;
}

function payloadText(p: Ipv4Packet): string {
  const t = p.payload;
  if (t.protocol === 'tcp') return t.data;
  if (t.protocol === 'udp') {
    if (t.data.app === 'raw') return t.data.text;
    if (t.data.app === 'dns') return t.data.name;
  }
  return '';
}

function addressMatches(spec: AddressSpec, ip: Ipv4): boolean {
  const inside = spec.net === null || inSubnet(ip, spec.net);
  return spec.negated ? !inside : inside;
}

function portMatches(spec: PortSpec | null, port: number | null): boolean {
  if (spec === null) return true;
  return port !== null && port >= spec.low && port <= spec.high;
}

// --- parsing ---

function ruleError(detail: string): SimError {
  return new SimError('invalid-argument', `ERROR: bad rule: ${detail}`);
}

export function parseRule(text: string, defaultSid: number): IdsRule {
  const trimmed = text.trim();
  const open = trimmed.indexOf('(');
  if (open < 0 || !trimmed.endsWith(')')) {
    throw ruleError('options must be in parentheses, e.g. (msg:"..."; sid:1000001;)');
  }
  const header = trimmed.slice(0, open).trim().split(/\s+/);
  if (header.length !== 7) {
    throw ruleError('expected: alert <proto> <src> <port> -> <dst> <port> (options)');
  }
  const [action, proto, src, srcPort, arrow, dst, dstPort] = header as [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  if (action.toLowerCase() !== 'alert') throw ruleError('this sensor supports "alert" rules only');
  const protocol = proto.toLowerCase();
  if (protocol !== 'ip' && protocol !== 'tcp' && protocol !== 'udp' && protocol !== 'icmp') {
    throw ruleError(`unknown protocol "${proto}"`);
  }
  if (arrow !== '->' && arrow !== '<>') throw ruleError(`direction must be -> or <>`);
  const ported = protocol === 'tcp' || protocol === 'udp';
  const options = parseOptions(trimmed.slice(open + 1, -1));

  const msg = options.get('msg');
  const sidText = options.get('sid');
  const sid = sidText === undefined ? defaultSid : Number(sidText);
  if (!Number.isInteger(sid) || sid < 1) throw ruleError(`sid must be a positive number`);

  const flagsText = options.get('flags');
  let flags: IdsRule['flags'] = null;
  if (flagsText !== undefined) {
    if (protocol !== 'tcp') throw ruleError('flags only applies to tcp rules');
    const match = /^([SAFRP]+)(\+?)$/i.exec(flagsText);
    if (!match) throw ruleError(`flags must be letters from S A F R P, got "${flagsText}"`);
    flags = { set: (match[1] ?? '').toUpperCase(), atLeast: match[2] === '+' };
  }

  const contentText = options.get('content');
  const content =
    contentText === undefined ? null : { text: contentText, nocase: options.has('nocase') };

  const rateText = options.get('detection_filter') ?? options.get('threshold');
  const rate = rateText === undefined ? null : parseRate(rateText, options.has('detection_filter'));

  return {
    sid,
    msg: msg ?? `sid ${sid}`,
    protocol,
    text: trimmed,
    src: parseAddress(src),
    srcPort: ported ? parsePort(srcPort) : anyPortOnly(srcPort),
    dst: parseAddress(dst),
    dstPort: ported ? parsePort(dstPort) : anyPortOnly(dstPort),
    bidirectional: arrow === '<>',
    flags,
    content,
    rate,
  };
}

function parseOptions(body: string): Map<string, string> {
  const options = new Map<string, string>();
  // Split on ";" outside quotes.
  const parts: string[] = [];
  let current = '';
  let quoted = false;
  for (const ch of body) {
    if (ch === '"') quoted = !quoted;
    if (ch === ';' && !quoted) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (quoted) throw ruleError('unterminated quote');
  if (current.trim() !== '') parts.push(current);
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed === '') continue;
    const colon = trimmed.indexOf(':');
    const key = (colon < 0 ? trimmed : trimmed.slice(0, colon)).trim().toLowerCase();
    let value = colon < 0 ? '' : trimmed.slice(colon + 1).trim();
    if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
      value = value.slice(1, -1);
    }
    if (
      ![
        'msg',
        'sid',
        'rev',
        'flags',
        'content',
        'nocase',
        'detection_filter',
        'threshold',
        'classtype',
      ].includes(key)
    ) {
      throw ruleError(`unknown option "${key}"`);
    }
    options.set(key, value);
  }
  return options;
}

function parseRate(text: string, detection: boolean): RateSpec {
  const fields = new Map<string, string>();
  for (const part of text.split(',')) {
    const [key, ...rest] = part.trim().split(/\s+/);
    if (key) fields.set(key.toLowerCase(), rest.join(' '));
  }
  const type = detection ? 'detection' : fields.get('type');
  if (type !== 'detection' && type !== 'limit' && type !== 'threshold' && type !== 'both') {
    throw ruleError('threshold type must be limit, threshold or both');
  }
  const track = fields.get('track');
  if (track !== 'by_src' && track !== 'by_dst') throw ruleError('track must be by_src or by_dst');
  const count = Number(fields.get('count'));
  const seconds = Number(fields.get('seconds'));
  if (!Number.isInteger(count) || count < 1 || !Number.isInteger(seconds) || seconds < 1) {
    throw ruleError('count and seconds must be positive whole numbers');
  }
  return { type, track, count, seconds };
}

function parseAddress(text: string): AddressSpec {
  const negated = text.startsWith('!');
  const value = negated ? text.slice(1) : text;
  if (value.toLowerCase() === 'any') {
    if (negated) throw ruleError('"!any" matches nothing');
    return { net: null, negated: false };
  }
  try {
    if (isIpv4(value)) return { net: { address: parseIpv4(value), prefix: 32 }, negated };
    return { net: parseCidr(value), negated };
  } catch {
    throw ruleError(`"${text}" is not any, an address or a network`);
  }
}

function parsePort(text: string): PortSpec | null {
  if (text.toLowerCase() === 'any') return null;
  const match = /^(\d*)(:?)(\d*)$/.exec(text);
  if (!match || (match[1] === '' && match[3] === '')) throw ruleError(`bad port "${text}"`);
  const low = match[1] === '' ? 0 : Number(match[1]);
  const high = match[2] === '' ? low : match[3] === '' ? 65_535 : Number(match[3]);
  if (low > 65_535 || high > 65_535 || low > high) throw ruleError(`bad port "${text}"`);
  return { low, high };
}

function anyPortOnly(text: string): null {
  if (text.toLowerCase() !== 'any') throw ruleError('ports only apply to tcp and udp rules');
  return null;
}

const sensors = new WeakMap<Simulation, Map<string, IdsSensor>>();

/** Turns a host into an IDS sensor fed by a network tap (see IdsSensor.watch). */
export function attachIdsSensor(
  sim: Simulation,
  hostId: string,
  watch: readonly string[] = [],
  rules: readonly string[] = [],
): IdsSensor {
  sim.host(hostId); // must exist
  for (const w of watch) {
    const deviceId = w.split(':')[0] ?? '';
    sim.device(deviceId);
  }
  const sensor = new IdsSensor(watch);
  for (const rule of rules) sensor.addRule(rule);
  const map = sensors.get(sim) ?? new Map<string, IdsSensor>();
  if (map.has(hostId)) throw new SimError('invalid-argument', `${hostId} is already an IDS sensor`);
  map.set(hostId, sensor);
  sensors.set(sim, map);
  sim.network.addTap((entry) => sensor.inspect(entry));
  return sensor;
}

export function idsSensor(sim: Simulation, hostId: string): IdsSensor | undefined {
  return sensors.get(sim)?.get(hostId);
}
