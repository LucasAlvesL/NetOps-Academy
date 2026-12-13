import { describe, expect, it } from 'vitest';
import { formatCidr, formatIpv4 } from './addressing/ipv4';
import { SimError, SimErrorCode } from './errors';
import { ScenarioSpec, buildSimulation } from './scenario';
import { LAN_SPEC } from './testing/lan';

function expectSimError(fn: () => unknown, code: SimErrorCode): void {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(SimError);
    expect((error as SimError).code).toBe(code);
    return;
  }
  throw new Error(`Expected SimError "${code}"`);
}

const withLinks = (links: ScenarioSpec['links']): ScenarioSpec => ({ ...LAN_SPEC, links });

describe('buildSimulation', () => {
  it('creates the devices, addresses and cables of the spec', () => {
    const sim = buildSimulation({
      seed: 1,
      devices: [
        { kind: 'switch', id: 'core', name: 'Core switch', ports: 4 },
        { kind: 'host', id: 'srv', ip: '192.168.10.5/24', gateway: '192.168.10.1' },
        { kind: 'host', id: 'blank' },
      ],
      links: [{ a: 'srv:eth0', b: 'core:Fa0/4', latencyMs: 3 }],
    });

    expect(sim.switchDevice('core').name).toBe('Core switch');
    expect(sim.switchDevice('core').ports).toEqual(['Fa0/1', 'Fa0/2', 'Fa0/3', 'Fa0/4']);
    const srv = sim.host('srv');
    expect(formatCidr(srv.address ?? { address: 0, prefix: 0 })).toBe('192.168.10.5/24');
    expect(formatIpv4(srv.gateway ?? 0)).toBe('192.168.10.1');
    expect(sim.host('blank').address).toBeNull();
    expect(sim.network.portStatus({ deviceId: 'core', port: 'Fa0/4' })).toBe('connected');
    expect(sim.network.portStatus({ deviceId: 'core', port: 'Fa0/1' })).toBe('notconnect');
  });

  it('generates the same MACs for the same seed, and different ones for another seed', () => {
    const macs = (seed: number): string[] =>
      ['pc1', 'pc2', 'pc3'].map((id) => buildSimulation({ ...LAN_SPEC, seed }).host(id).mac);
    expect(macs(42)).toEqual(macs(42));
    expect(macs(42)).not.toEqual(macs(43));
    expect(new Set(macs(42)).size).toBe(3);
  });

  it('honours a fixed MAC and rejects duplicates', () => {
    const fixed = {
      ...LAN_SPEC,
      devices: [{ kind: 'host' as const, id: 'h1', mac: '02-AA-00-00-00-01' }],
    };
    expect(buildSimulation({ ...fixed, links: [] }).host('h1').mac).toBe('02:aa:00:00:00:01');
    expectSimError(
      () =>
        buildSimulation({
          seed: 1,
          devices: [
            { kind: 'host', id: 'h1', mac: '02:aa:00:00:00:01' },
            { kind: 'host', id: 'h2', mac: '02:aa:00:00:00:01' },
          ],
          links: [],
        }),
      'invalid-scenario',
    );
  });

  it('rejects invalid definitions with a precise error', () => {
    expectSimError(
      () =>
        buildSimulation({
          ...LAN_SPEC,
          devices: [...LAN_SPEC.devices, { kind: 'host', id: 'pc1' }],
        }),
      'invalid-scenario',
    );
    expectSimError(
      () => buildSimulation({ seed: 1, devices: [{ kind: 'host', id: 'PC 1' }], links: [] }),
      'invalid-scenario',
    );
    expectSimError(
      () => buildSimulation(withLinks([{ a: 'pc1:eth0', b: 'ghost:Fa0/1' }])),
      'unknown-device',
    );
    expectSimError(
      () => buildSimulation(withLinks([{ a: 'pc1:eth9', b: 'sw1:Fa0/1' }])),
      'unknown-port',
    );
    expectSimError(
      () =>
        buildSimulation(
          withLinks([
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'pc2:eth0', b: 'sw1:Fa0/1' },
          ]),
        ),
      'port-in-use',
    );
    expectSimError(
      () => buildSimulation(withLinks([{ a: 'pc1eth0', b: 'sw1:Fa0/1' }])),
      'invalid-scenario',
    );
    expectSimError(
      () =>
        buildSimulation({
          seed: 1,
          devices: [{ kind: 'host', id: 'h1', ip: '10.0.0.300/24' }],
          links: [],
        }),
      'invalid-address',
    );
    expectSimError(
      () =>
        buildSimulation({
          seed: 1,
          devices: [{ kind: 'host', id: 'h1', ip: '10.0.0.5/24', gateway: '10.9.9.1' }],
          links: [],
        }),
      'invalid-argument',
    );
  });
});
