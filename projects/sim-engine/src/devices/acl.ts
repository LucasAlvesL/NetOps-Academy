import { Ipv4, formatIpv4, isIpv4, parseIpv4 } from '../addressing/ipv4';
import { SimError } from '../errors';
import { Ipv4Packet, WELL_KNOWN_PORTS } from '../packets';

/**
 * Cisco numbered access lists. Standard lists (1-99) match the source address only; extended
 * lists (100-199) match protocol, source, destination and ports. Entries are checked top-down,
 * the first match wins, and everything else hits the invisible "deny any" at the end — the rule
 * that has locked more administrators out of more networks than any other.
 */
export type AclAction = 'permit' | 'deny';
export type AclProtocol = 'ip' | 'icmp' | 'tcp' | 'udp';

export interface AddressMatch {
  readonly address: Ipv4;
  /** Wildcard mask: 1-bits are "don't care". */
  readonly wildcard: Ipv4;
}

export interface PortMatch {
  readonly op: 'eq' | 'neq' | 'lt' | 'gt' | 'range';
  readonly low: number;
  readonly high: number;
}

export interface AclEntry {
  readonly sequence: number;
  readonly action: AclAction;
  readonly protocol: AclProtocol;
  readonly source: AddressMatch;
  readonly sourcePort: PortMatch | null;
  readonly destination: AddressMatch;
  readonly destinationPort: PortMatch | null;
  /** TCP only: matches segments with ACK or RST set (return traffic of an existing connection). */
  readonly established: boolean;
  /** The entry as `show access-lists` prints it. */
  readonly text: string;
  matches: number;
}

export const ANY: AddressMatch = { address: 0, wildcard: 0xffffffff };

const PORT_NAMES: Readonly<Record<string, number>> = Object.fromEntries(
  Object.entries(WELL_KNOWN_PORTS).map(([port, name]) => [name, Number(port)]),
);
// IOS spells a few differently from /etc/services.
const IOS_PORT_NAMES: Readonly<Record<string, number>> = {
  ...PORT_NAMES,
  www: 80,
  bootps: 67,
  bootpc: 68,
  pop3: 110,
};
const PORT_DISPLAY: Readonly<Record<number, string>> = {
  21: 'ftp',
  22: '22',
  23: 'telnet',
  25: 'smtp',
  53: 'domain',
  67: 'bootps',
  68: 'bootpc',
  80: 'www',
  110: 'pop3',
  443: '443',
};

export function aclKind(number: number): 'standard' | 'extended' {
  if (Number.isInteger(number) && number >= 1 && number <= 99) return 'standard';
  if (Number.isInteger(number) && number >= 100 && number <= 199) return 'extended';
  throw new SimError(
    'invalid-argument',
    '% Access lists are numbered 1-99 (standard) or 100-199 (extended)',
  );
}

export class AccessList {
  readonly kind: 'standard' | 'extended';
  private readonly list: AclEntry[] = [];

  constructor(readonly number: number) {
    this.kind = aclKind(number);
  }

  get entries(): readonly AclEntry[] {
    return this.list;
  }

  /** Parses everything after `access-list <number>`, e.g. `deny tcp any host 10.0.0.5 eq 23`. */
  add(tokens: readonly string[]): void {
    const words = tokens.map((t) => t.toLowerCase());
    const action = words[0];
    if (action !== 'permit' && action !== 'deny') {
      throw new SimError('invalid-argument', '% Expected permit, deny or remark');
    }
    const sequence = (this.list.at(-1)?.sequence ?? 0) + 10;
    const entry =
      this.kind === 'standard'
        ? parseStandard(action, words.slice(1), sequence)
        : parseExtended(action, words.slice(1), sequence);
    this.list.push(entry);
  }

  /** First matching entry decides; no match means the implicit deny. Counts matches. */
  evaluate(packet: Ipv4Packet): AclAction {
    for (const entry of this.list) {
      if (entryMatches(entry, packet)) {
        entry.matches++;
        return entry.action;
      }
    }
    return 'deny';
  }

  /** Whether an address is permitted, for lists used to select traffic (NAT). Does not count. */
  permitsSource(ip: Ipv4): boolean {
    for (const entry of this.list) {
      if (addressMatches(entry.source, ip)) return entry.action === 'permit';
    }
    return false;
  }
}

function parseStandard(action: AclAction, words: readonly string[], sequence: number): AclEntry {
  const reader = new Reader(words);
  const source = reader.address();
  reader.end();
  return {
    sequence,
    action,
    protocol: 'ip',
    source,
    sourcePort: null,
    destination: ANY,
    destinationPort: null,
    established: false,
    text: `${action} ${formatStandardAddress(source)}`,
    matches: 0,
  };
}

function parseExtended(action: AclAction, words: readonly string[], sequence: number): AclEntry {
  const reader = new Reader(words);
  const protocol = reader.word();
  if (protocol !== 'ip' && protocol !== 'icmp' && protocol !== 'tcp' && protocol !== 'udp') {
    throw new SimError('invalid-argument', '% Protocol must be ip, icmp, tcp or udp');
  }
  const ports = protocol === 'tcp' || protocol === 'udp';
  const source = reader.address();
  const sourcePort = ports ? reader.portMatch() : null;
  const destination = reader.address();
  const destinationPort = ports ? reader.portMatch() : null;
  const established = protocol === 'tcp' && reader.optional('established');
  reader.end();
  const parts = [
    action,
    protocol,
    formatAddress(source),
    sourcePort ? formatPort(sourcePort) : null,
    formatAddress(destination),
    destinationPort ? formatPort(destinationPort) : null,
    established ? 'established' : null,
  ];
  return {
    sequence,
    action,
    protocol,
    source,
    sourcePort,
    destination,
    destinationPort,
    established,
    text: parts.filter((p) => p !== null).join(' '),
    matches: 0,
  };
}

class Reader {
  private index = 0;
  constructor(private readonly words: readonly string[]) {}

  word(): string {
    const word = this.words[this.index++];
    if (word === undefined) throw new SimError('invalid-argument', '% Incomplete command.');
    return word;
  }

  optional(word: string): boolean {
    if (this.words[this.index] === word) {
      this.index++;
      return true;
    }
    return false;
  }

  address(): AddressMatch {
    const first = this.word();
    if (first === 'any') return ANY;
    if (first === 'host') return { address: ip(this.word()), wildcard: 0 };
    const address = ip(first);
    const next = this.words[this.index];
    const wildcard = next !== undefined && isIpv4(next) ? ip(this.word()) : 0;
    return { address: (address & ~wildcard) >>> 0, wildcard };
  }

  portMatch(): PortMatch | null {
    const op = this.words[this.index];
    if (op !== 'eq' && op !== 'neq' && op !== 'lt' && op !== 'gt' && op !== 'range') return null;
    this.index++;
    const low = port(this.word());
    const high = op === 'range' ? port(this.word()) : low;
    if (high < low) throw new SimError('invalid-argument', '% Invalid port range');
    return { op, low, high };
  }

  end(): void {
    if (this.index < this.words.length) {
      throw new SimError(
        'invalid-argument',
        `% Invalid input detected at "${this.words[this.index]}"`,
      );
    }
  }
}

function entryMatches(entry: AclEntry, packet: Ipv4Packet): boolean {
  const t = packet.payload;
  if (entry.protocol !== 'ip' && entry.protocol !== t.protocol) return false;
  if (!addressMatches(entry.source, packet.src)) return false;
  if (!addressMatches(entry.destination, packet.dst)) return false;
  if (t.protocol === 'tcp' || t.protocol === 'udp') {
    if (entry.sourcePort && !portMatches(entry.sourcePort, t.srcPort)) return false;
    if (entry.destinationPort && !portMatches(entry.destinationPort, t.dstPort)) return false;
    if (entry.established && t.protocol === 'tcp' && !t.flags.ack && !t.flags.rst) return false;
  }
  return true;
}

export function addressMatches(match: AddressMatch, ip: Ipv4): boolean {
  return (ip & ~match.wildcard) >>> 0 === (match.address & ~match.wildcard) >>> 0;
}

function portMatches(match: PortMatch, value: number): boolean {
  switch (match.op) {
    case 'eq':
      return value === match.low;
    case 'neq':
      return value !== match.low;
    case 'lt':
      return value < match.low;
    case 'gt':
      return value > match.low;
    case 'range':
      return value >= match.low && value <= match.high;
  }
}

function formatStandardAddress(match: AddressMatch): string {
  if (match.wildcard === 0xffffffff) return 'any';
  if (match.wildcard === 0) return formatIpv4(match.address);
  return `${formatIpv4(match.address)}, wildcard bits ${formatIpv4(match.wildcard)}`;
}

function formatAddress(match: AddressMatch): string {
  if (match.wildcard === 0xffffffff) return 'any';
  if (match.wildcard === 0) return `host ${formatIpv4(match.address)}`;
  return `${formatIpv4(match.address)} ${formatIpv4(match.wildcard)}`;
}

function formatPort(match: PortMatch): string {
  const name = (p: number): string => PORT_DISPLAY[p] ?? String(p);
  return match.op === 'range'
    ? `range ${name(match.low)} ${name(match.high)}`
    : `${match.op} ${name(match.low)}`;
}

function ip(text: string): Ipv4 {
  return parseIpv4(text);
}

function port(text: string): number {
  const named = IOS_PORT_NAMES[text];
  const value = named ?? (/^\d+$/.test(text) ? Number(text) : NaN);
  if (!Number.isInteger(value) || value < 0 || value > 65_535) {
    throw new SimError('invalid-argument', `% Invalid port "${text}"`);
  }
  return value;
}
