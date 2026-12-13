import { describe, expect, it } from 'vitest';
import { BROADCAST_MAC, Mac, parseMac } from '../addressing/mac';
import { SimError } from '../errors';
import { DeviceContext } from '../network';
import { EthernetFrame } from '../packets';
import { buildSimulation } from '../scenario';
import { ip, lan } from '../testing/lan';
import { Switch, SwitchOptions } from './switch';

const A = parseMac('02:00:00:00:00:0a');
const B = parseMac('02:00:00:00:00:0b');
const C = parseMac('02:00:00:00:00:0c');

function frame(src: Mac, dst: Mac): EthernetFrame {
  return {
    src,
    dst,
    payload: {
      kind: 'ipv4',
      src: 1,
      dst: 2,
      ttl: 64,
      payload: { protocol: 'icmp', type: 'echo-request', id: 1, seq: 1 },
    },
  };
}

/** A switch wired to a fake context that records which ports it transmits on. */
function testSwitch(options: SwitchOptions = { ports: 4 }) {
  const clock = { now: 0 };
  const sent: string[] = [];
  const ctx: DeviceContext = {
    now: () => clock.now,
    schedule: () => undefined,
    transmit: (port) => sent.push(port),
  };
  const sw = new Switch('sw1', 'sw1', ctx, options);
  const take = (): string[] => sent.splice(0);
  return { sw, clock, take };
}

describe('Switch (unit)', () => {
  it('floods unknown unicast to every port except the ingress', () => {
    const { sw, take } = testSwitch();
    sw.receive('Fa0/1', frame(A, B));
    expect(take()).toEqual(['Fa0/2', 'Fa0/3', 'Fa0/4']);
  });

  it('forwards known unicast only to the learned port', () => {
    const { sw, take } = testSwitch();
    sw.receive('Fa0/1', frame(A, B));
    take();
    sw.receive('Fa0/2', frame(B, A));
    expect(take()).toEqual(['Fa0/1']);
    expect(sw.macTable().map((e) => [e.mac, e.port])).toEqual([
      [A, 'Fa0/1'],
      [B, 'Fa0/2'],
    ]);
  });

  it('always floods broadcast and never learns group addresses as sources', () => {
    const { sw, take } = testSwitch();
    sw.receive('Fa0/1', frame(A, B));
    sw.receive('Fa0/2', frame(B, A));
    take();
    sw.receive('Fa0/1', frame(A, BROADCAST_MAC));
    expect(take()).toEqual(['Fa0/2', 'Fa0/3', 'Fa0/4']);
    sw.receive('Fa0/3', frame(BROADCAST_MAC, A));
    expect(sw.macTable().some((e) => e.mac === BROADCAST_MAC)).toBe(false);
  });

  it('filters frames whose destination is on the ingress port', () => {
    const { sw, take } = testSwitch();
    sw.receive('Fa0/1', frame(A, B));
    take();
    sw.receive('Fa0/1', frame(C, A)); // C and A share a hub on Fa0/1
    expect(take()).toEqual([]);
  });

  it('moves a MAC that appears on a different port', () => {
    const { sw } = testSwitch();
    sw.receive('Fa0/1', frame(A, B));
    sw.receive('Fa0/3', frame(A, B));
    expect(sw.macTable()).toEqual([{ mac: A, port: 'Fa0/3', learnedAt: 0 }]);
  });

  it('ages out idle entries', () => {
    const { sw, clock, take } = testSwitch({ ports: 4, camAgingMs: 1_000 });
    sw.receive('Fa0/1', frame(A, B));
    clock.now = 1_001;
    expect(sw.macTable()).toEqual([]);
    take();
    sw.receive('Fa0/2', frame(B, A));
    expect(take()).toEqual(['Fa0/1', 'Fa0/3', 'Fa0/4']); // A forgotten: flood again
  });

  it('stops learning when the MAC table is full, so new MACs flood (CAM overflow)', () => {
    const { sw, take } = testSwitch({ ports: 4, camCapacity: 1 });
    sw.receive('Fa0/1', frame(A, C));
    sw.receive('Fa0/2', frame(B, C));
    expect(sw.macTable().map((e) => e.mac)).toEqual([A]);
    take();
    sw.receive('Fa0/1', frame(A, B));
    expect(take()).toEqual(['Fa0/2', 'Fa0/3', 'Fa0/4']);
  });

  it('clears the MAC table on demand', () => {
    const { sw } = testSwitch();
    sw.receive('Fa0/1', frame(A, B));
    sw.clearMacTable();
    expect(sw.macTable()).toEqual([]);
  });

  it('validates its options', () => {
    expect(() => testSwitch({ ports: 0 })).toThrow(SimError);
    expect(() => testSwitch({ ports: 49 })).toThrow(SimError);
    expect(() => testSwitch({ camCapacity: 0 })).toThrow(SimError);
    expect(() => testSwitch({ camAgingMs: 0 })).toThrow(SimError);
  });
});

describe('Switch (in a network)', () => {
  it('floods the ARP request but delivers the reply and the ping only to the right PCs', () => {
    const sim = lan();
    const session = sim.host('pc1').ping(ip('10.0.0.20'), { count: 1 });
    sim.runUntil(() => session.done, 10_000);

    const fromSwitch = sim.network.capture().filter((c) => c.from.deviceId === 'sw1');
    const deliveredTo = (pred: (f: EthernetFrame) => boolean): string[] =>
      fromSwitch.filter((c) => pred(c.frame)).map((c) => c.to.deviceId);

    const arpRequest = (f: EthernetFrame): boolean =>
      f.payload.kind === 'arp' && f.payload.op === 'request';
    const arpReply = (f: EthernetFrame): boolean =>
      f.payload.kind === 'arp' && f.payload.op === 'reply';
    const icmp = (f: EthernetFrame): boolean => f.payload.kind === 'ipv4';

    expect(deliveredTo(arpRequest)).toEqual(['pc2', 'pc3']);
    expect(deliveredTo(arpReply)).toEqual(['pc1']);
    expect(deliveredTo(icmp)).toEqual(['pc2', 'pc1']);
    expect(
      sim
        .switchDevice('sw1')
        .macTable()
        .map((e) => e.port),
    ).toEqual(['Fa0/1', 'Fa0/2']);
  });

  it('turns a switching loop into a broadcast storm (no Spanning Tree yet)', () => {
    const sim = buildSimulation({
      seed: 7,
      devices: [
        { kind: 'switch', id: 'sw1' },
        { kind: 'switch', id: 'sw2' },
        { kind: 'host', id: 'pc1', ip: '10.0.0.10/24' },
        { kind: 'host', id: 'pc2', ip: '10.0.0.20/24' },
      ],
      links: [
        { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
        { a: 'pc2:eth0', b: 'sw2:Fa0/1' },
        { a: 'sw1:Fa0/7', b: 'sw2:Fa0/7' },
        { a: 'sw1:Fa0/8', b: 'sw2:Fa0/8' },
      ],
    });
    sim.host('pc1').ping(ip('10.0.0.20'), { count: 1 });

    const result = sim.runFor(1_000, 20_000);

    expect(result.stoppedBy).toBe('event-limit');
    expect(sim.network.framesTransmitted).toBeGreaterThan(10_000);
  });
});
