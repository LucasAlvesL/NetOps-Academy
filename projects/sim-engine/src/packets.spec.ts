import { describe, expect, it } from 'vitest';
import { parseIpv4 } from './addressing/ipv4';
import { BROADCAST_MAC, ZERO_MAC, parseMac } from './addressing/mac';
import { DEFAULT_TTL, EthernetFrame, describeFrame } from './packets';

const a = parseMac('02:00:00:00:00:0a');
const b = parseMac('02:00:00:00:00:0b');

describe('describeFrame', () => {
  it('describes ARP requests and replies like tcpdump', () => {
    const request: EthernetFrame = {
      src: a,
      dst: BROADCAST_MAC,
      payload: {
        kind: 'arp',
        op: 'request',
        senderMac: a,
        senderIp: parseIpv4('10.0.0.1'),
        targetMac: ZERO_MAC,
        targetIp: parseIpv4('10.0.0.2'),
      },
    };
    expect(describeFrame(request)).toBe('ARP, Request who-has 10.0.0.2 tell 10.0.0.1');

    const reply: EthernetFrame = {
      src: b,
      dst: a,
      payload: {
        kind: 'arp',
        op: 'reply',
        senderMac: b,
        senderIp: parseIpv4('10.0.0.2'),
        targetMac: a,
        targetIp: parseIpv4('10.0.0.1'),
      },
    };
    expect(describeFrame(reply)).toBe('ARP, Reply 10.0.0.2 is-at 02:00:00:00:00:0b');
  });

  it('describes ICMP echo traffic', () => {
    const frame: EthernetFrame = {
      src: a,
      dst: b,
      payload: {
        kind: 'ipv4',
        src: parseIpv4('10.0.0.1'),
        dst: parseIpv4('10.0.0.2'),
        ttl: DEFAULT_TTL,
        payload: { protocol: 'icmp', type: 'echo-request', id: 7, seq: 1 },
      },
    };
    expect(describeFrame(frame)).toBe(
      'IP 10.0.0.1 > 10.0.0.2: ICMP echo request, id 7, seq 1, ttl 64',
    );
  });
});
