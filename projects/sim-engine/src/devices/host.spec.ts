import { describe, expect, it } from 'vitest';
import { parseCidr } from '../addressing/ipv4';
import { parseMac } from '../addressing/mac';
import { SimError } from '../errors';
import { EthernetFrame } from '../packets';
import { Simulation } from '../simulation';
import { ip, lan } from '../testing/lan';

function pingAndWait(sim: Simulation, from: string, target: string, count = 1) {
  const session = sim.host(from).ping(ip(target), { count });
  sim.runUntil(() => session.done, 30_000);
  return session;
}

function arpRequestsFrom(sim: Simulation, deviceId: string): number {
  return sim.network
    .capture()
    .filter(
      (c) =>
        c.from.deviceId === deviceId &&
        c.frame.payload.kind === 'arp' &&
        c.frame.payload.op === 'request',
    ).length;
}

describe('Host: ARP and ICMP', () => {
  it('resolves the neighbour with ARP, then pings successfully', () => {
    const sim = lan();
    const session = pingAndWait(sim, 'pc1', '10.0.0.20', 2);

    expect(session.error).toBeNull();
    expect(session.outcomes.map((o) => o.kind)).toEqual(['reply', 'reply']);
    const [first, second] = session.outcomes;
    // 4 link hops per round trip at 1 ms each; the first probe also waits for ARP.
    expect(second).toMatchObject({ kind: 'reply', rttMs: 4, ttl: 64 });
    expect(first?.kind === 'reply' && first.rttMs).toBe(8);
    expect(arpRequestsFrom(sim, 'pc1')).toBe(1);
  });

  it('fills both ARP caches, but bystanders do not learn new entries', () => {
    const sim = lan();
    pingAndWait(sim, 'pc1', '10.0.0.20');

    expect(
      sim
        .host('pc1')
        .arpTable()
        .map((e) => e.mac),
    ).toEqual([sim.host('pc2').mac]);
    expect(
      sim
        .host('pc2')
        .arpTable()
        .map((e) => e.mac),
    ).toEqual([sim.host('pc1').mac]);
    expect(sim.host('pc3').arpTable()).toEqual([]);
  });

  it('gives up after 3 ARP requests and reports the host unreachable', () => {
    const sim = lan();
    const session = pingAndWait(sim, 'pc1', '10.0.0.99');

    expect(session.outcomes).toEqual([{ seq: 1, kind: 'unreachable' }]);
    expect(arpRequestsFrom(sim, 'pc1')).toBe(3);
    expect(sim.host('pc1').pendingResolutions()).toEqual([]);
  });

  it('refuses off-subnet destinations when there is no default gateway', () => {
    const sim = lan();
    const session = pingAndWait(sim, 'pc1', '8.8.8.8');
    expect(session.error).toBe('Network is unreachable');
    expect(sim.network.framesTransmitted).toBe(0);
  });

  it('sends off-subnet packets to the gateway MAC', () => {
    const sim = lan();
    sim.host('pc1').setGateway(ip('10.0.0.20')); // pc2 is not a router: it will drop them
    const session = pingAndWait(sim, 'pc1', '8.8.8.8');

    const echo = sim.network
      .capture()
      .find((c) => c.from.deviceId === 'pc1' && c.frame.payload.kind === 'ipv4');
    expect(echo?.frame.dst).toBe(sim.host('pc2').mac);
    expect(session.outcomes).toEqual([{ seq: 1, kind: 'timeout' }]);
  });

  it('answers a ping to itself without touching the wire', () => {
    const sim = lan();
    const session = pingAndWait(sim, 'pc1', '10.0.0.10');
    expect(session.outcomes[0]?.kind).toBe('reply');
    expect(sim.network.framesTransmitted).toBe(0);
  });

  it('cannot reach a neighbour whose cable is unplugged', () => {
    const sim = lan();
    const link = sim.network.linkAt({ deviceId: 'pc2', port: 'eth0' });
    sim.network.setLinkUp(link?.id ?? '', false);
    expect(pingAndWait(sim, 'pc1', '10.0.0.20').outcomes[0]?.kind).toBe('unreachable');
  });
});

describe('Host: misconfiguration scenarios', () => {
  it('a host on the wrong subnet cannot be reached', () => {
    const sim = lan();
    sim.host('pc2').setAddress(parseCidr('10.0.1.20/24'));
    expect(pingAndWait(sim, 'pc1', '10.0.1.20').error).toBe('Network is unreachable');
  });

  it('a too-wide mask gets requests through, but the reply cannot come back', () => {
    const sim = lan();
    sim.host('pc1').setAddress(parseCidr('10.0.0.10/16')); // thinks 10.0.1.20 is local
    sim.host('pc2').setAddress(parseCidr('10.0.1.20/24')); // thinks 10.0.0.10 is remote, no gateway

    const session = pingAndWait(sim, 'pc1', '10.0.1.20');

    const pc2Received = sim.network
      .capture()
      .some((c) => c.to.deviceId === 'pc2' && c.frame.payload.kind === 'ipv4');
    expect(pc2Received).toBe(true);
    expect(session.outcomes).toEqual([{ seq: 1, kind: 'timeout' }]);
  });

  it('requires the default gateway to be on the local subnet', () => {
    const sim = lan();
    expect(() => sim.host('pc1').setGateway(ip('10.0.1.1'))).toThrow(/Nexthop has invalid gateway/);
    const bare = new Simulation().addHost('h1');
    expect(() => bare.setGateway(ip('10.0.0.1'))).toThrow(SimError);
  });

  it('removing the address also removes the default route', () => {
    const sim = lan();
    const pc1 = sim.host('pc1');
    pc1.setGateway(ip('10.0.0.1'));
    pc1.setAddress(null);
    expect(pc1.gateway).toBeNull();
    expect(pingAndWait(sim, 'pc1', '10.0.0.20').error).toBe('Network is unreachable');
  });

  it('validates ping options', () => {
    const pc1 = lan().host('pc1');
    expect(() => pc1.ping(ip('10.0.0.20'), { count: 0 })).toThrow(SimError);
    expect(() => pc1.ping(ip('10.0.0.20'), { count: 101 })).toThrow(SimError);
    expect(() => pc1.ping(ip('10.0.0.20'), { timeoutMs: 0 })).toThrow(SimError);
  });
});

describe('Host: ARP trust (why ARP spoofing works)', () => {
  function forgedReply(sim: Simulation, claimedIp: string, victim: string): EthernetFrame {
    const attacker = sim.host('pc3');
    const target = sim.host(victim);
    return {
      src: attacker.mac,
      dst: target.mac,
      payload: {
        kind: 'arp',
        op: 'reply',
        senderMac: attacker.mac,
        senderIp: ip(claimedIp),
        targetMac: target.mac,
        targetIp: target.address?.address ?? 0,
      },
    };
  }

  it('overwrites an existing entry with an unsolicited, forged reply', () => {
    const sim = lan();
    pingAndWait(sim, 'pc1', '10.0.0.20');

    sim.network.transmit({ deviceId: 'pc3', port: 'eth0' }, forgedReply(sim, '10.0.0.20', 'pc1'));
    sim.runUntilIdle();

    const entry = sim
      .host('pc1')
      .arpTable()
      .find((e) => e.ip === ip('10.0.0.20'));
    expect(entry?.mac).toBe(sim.host('pc3').mac);

    // pc1's traffic for pc2 now goes to the attacker (who drops it here).
    const session = pingAndWait(sim, 'pc1', '10.0.0.20');
    expect(session.outcomes[0]?.kind).toBe('timeout');
    const lastEcho = sim.network
      .capture()
      .filter((c) => c.from.deviceId === 'sw1' && c.frame.payload.kind === 'ipv4')
      .at(-1);
    expect(lastEcho?.to.deviceId).toBe('pc3');
  });

  it('ignores unsolicited replies about addresses it has never used', () => {
    const sim = lan();
    sim.network.transmit({ deviceId: 'pc3', port: 'eth0' }, forgedReply(sim, '10.0.0.77', 'pc1'));
    sim.runUntilIdle();
    expect(sim.host('pc1').arpTable()).toEqual([]);
  });

  it('ignores frames addressed to another MAC', () => {
    const sim = lan();
    const pc2 = sim.host('pc2');
    pc2.receive('eth0', {
      src: sim.host('pc1').mac,
      dst: parseMac('02:99:99:99:99:99'),
      payload: {
        kind: 'ipv4',
        src: ip('10.0.0.10'),
        dst: ip('10.0.0.20'),
        ttl: 64,
        payload: { protocol: 'icmp', type: 'echo-request', id: 1, seq: 1 },
      },
    });
    sim.runUntilIdle();
    expect(sim.network.framesTransmitted).toBe(0);
  });
});
