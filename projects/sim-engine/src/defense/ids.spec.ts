import { describe, expect, it } from 'vitest';
import { parseMac } from '../addressing/mac';
import { CapturedFrame } from '../network';
import { EthernetFrame, TcpFlags } from '../packets';
import { ip } from '../testing/lan';
import { IdsSensor, formatAlert, parseRule } from './ids';

const MAC = parseMac('02:00:00:00:00:01');
let seq = 0;

function seen(frame: EthernetFrame, time = 0, at = 'sw1:Fa0/1'): CapturedFrame {
  const [deviceId = '', port = ''] = at.split(':');
  return {
    seq: seq++,
    time,
    linkId: 'l',
    from: { deviceId, port },
    to: { deviceId: 'x', port: 'eth0' },
    frame,
  };
}

function tcp(
  src: string,
  dst: string,
  dport: number,
  flags: TcpFlags = { syn: true },
  data = '',
): EthernetFrame {
  return {
    src: MAC,
    dst: MAC,
    payload: {
      kind: 'ipv4',
      src: ip(src),
      dst: ip(dst),
      ttl: 64,
      payload: { protocol: 'tcp', srcPort: 40000, dstPort: dport, seq: 0, ack: 0, flags, data },
    },
  };
}

describe('parseRule', () => {
  it('parses a full rule', () => {
    const rule = parseRule(
      'alert tcp !10.0.0.0/24 any -> 10.0.0.5 1:1024 (msg:"Probe; low port"; flags:S; sid:42;)',
      1,
    );
    expect(rule).toMatchObject({
      sid: 42,
      msg: 'Probe; low port',
      protocol: 'tcp',
      dstPort: { low: 1, high: 1024 },
    });
  });

  it('rejects malformed rules with readable errors', () => {
    expect(() => parseRule('alert tcp any any -> any any', 1)).toThrow(/parentheses/);
    expect(() => parseRule('drop tcp any any -> any any (sid:1;)', 1)).toThrow(/"alert"/);
    expect(() => parseRule('alert gre any any -> any any (sid:1;)', 1)).toThrow(/protocol/);
    expect(() => parseRule('alert icmp any 22 -> any any (sid:1;)', 1)).toThrow(/ports only/);
    expect(() => parseRule('alert tcp any any -> any any (bogus:1;)', 1)).toThrow(/unknown option/);
    expect(() => parseRule('alert udp any any -> any any (flags:S;)', 1)).toThrow(/tcp rules/);
    expect(() => parseRule('alert tcp any any -> any 99999 (sid:1;)', 1)).toThrow(/bad port/);
    expect(() => parseRule('alert tcp any any -> any any (msg:"x; sid:1;)', 1)).toThrow(/quote/);
  });
});

describe('IdsSensor', () => {
  it('alerts on matching flags and content, and ignores the rest', () => {
    const ids = new IdsSensor();
    ids.addRule('alert tcp any any -> any 22 (msg:"SSH attempt"; flags:S; sid:1000001;)');
    ids.addRule(
      'alert tcp any any -> any 80 (msg:"Admin page"; content:"/ADMIN"; nocase; sid:1000002;)',
    );
    ids.inspect(seen(tcp('10.0.0.66', '10.0.0.5', 22)));
    ids.inspect(seen(tcp('10.0.0.66', '10.0.0.5', 22, { syn: true, ack: true })));
    ids.inspect(
      seen(tcp('10.0.0.66', '10.0.0.80', 80, { ack: true, psh: true }, 'GET /admin HTTP/1.1')),
    );
    expect(ids.alerts.map((a) => a.sid)).toEqual([1000001, 1000002]);
    expect(formatAlert(ids.alerts[0]!)).toBe(
      '0.000s [**] [1:1000001:1] SSH attempt [**] {TCP} 10.0.0.66:40000 -> 10.0.0.5:22',
    );
  });

  it('inspects a frame once even if it crosses several watched links', () => {
    const ids = new IdsSensor();
    ids.addRule('alert ip any any -> any any (sid:7;)');
    const frame = tcp('1.1.1.1', '2.2.2.2', 80);
    ids.inspect(seen(frame, 0, 'sw1:Fa0/1'));
    ids.inspect(seen(frame, 1, 'sw1:Fa0/2'));
    expect(ids.alerts).toHaveLength(1);
  });

  it('only sees what its tap watches', () => {
    const ids = new IdsSensor(['r1']);
    ids.addRule('alert ip any any -> any any (sid:7;)');
    ids.inspect(seen(tcp('1.1.1.1', '2.2.2.2', 80), 0, 'sw1:Fa0/1'));
    ids.inspect(seen(tcp('1.1.1.1', '2.2.2.2', 80), 0, 'r1:Gi0/0'));
    expect(ids.alerts).toHaveLength(1);
  });

  it('detection_filter alerts only past the count within the window, per source', () => {
    const ids = new IdsSensor();
    ids.addRule(
      'alert tcp any any -> any any (msg:"Scan"; flags:S; detection_filter:track by_src, count 3, seconds 10; sid:9;)',
    );
    for (let port = 1; port <= 5; port++)
      ids.inspect(seen(tcp('10.0.0.66', '10.0.0.5', port), port * 100));
    ids.inspect(seen(tcp('10.0.0.10', '10.0.0.5', 80), 600));
    ids.inspect(seen(tcp('10.0.0.66', '10.0.0.5', 6), 20_000)); // window passed
    expect(ids.alerts.map((a) => a.dstPort)).toEqual([4, 5]);
  });

  it('threshold limit caps alerts per window', () => {
    const ids = new IdsSensor();
    ids.addRule(
      'alert tcp any any -> any any (threshold:type limit, track by_src, count 2, seconds 60; sid:5;)',
    );
    for (let i = 0; i < 5; i++) ids.inspect(seen(tcp('10.0.0.66', '10.0.0.5', 80 + i), i));
    expect(ids.alerts).toHaveLength(2);
  });

  it('assigns sids, rejects duplicates, removes rules and clears alerts', () => {
    const ids = new IdsSensor();
    expect(ids.addRule('alert icmp any any -> any any (msg:"ping";)').sid).toBe(1000001);
    expect(() => ids.addRule('alert icmp any any -> any any (sid:1000001;)')).toThrow(/duplicate/);
    expect(ids.removeRule(1000001)).toBe(true);
    expect(ids.removeRule(1000001)).toBe(false);
    ids.clearAlerts();
    expect(ids.alerts).toEqual([]);
  });
});
