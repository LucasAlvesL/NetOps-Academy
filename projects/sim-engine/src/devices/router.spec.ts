import { describe, expect, it } from 'vitest';
import { parseIpv4 } from '../addressing/ipv4';
import { runCommand } from '../cli/cli';
import { grade, hostCanReach, loopFree } from '../grading/checks';
import { ScenarioSpec, buildSimulation } from '../scenario';
import { networkSnapshot } from '../snapshot';

/** pc1 (10.0.1.0/24) — r1 — pc2 (10.0.2.0/24), each LAN behind its own switch. */
const TWO_LANS: ScenarioSpec = {
  seed: 3,
  devices: [
    {
      kind: 'router',
      id: 'r1',
      name: 'R1',
      interfaces: { 'Gi0/0': { ip: '10.0.1.1/24' }, 'Gi0/1': { ip: '10.0.2.1/24' } },
    },
    { kind: 'switch', id: 'sw1' },
    { kind: 'switch', id: 'sw2' },
    { kind: 'host', id: 'pc1', ip: '10.0.1.10/24', gateway: '10.0.1.1' },
    { kind: 'host', id: 'pc2', ip: '10.0.2.20/24', gateway: '10.0.2.1' },
  ],
  links: [
    { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
    { a: 'r1:Gi0/1', b: 'sw2:Fa0/8' },
    { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
    { a: 'pc2:eth0', b: 'sw2:Fa0/1' },
  ],
};

const out = (r: { output: readonly string[] }): string => r.output.join('\n');

describe('Router forwarding', () => {
  it('routes between two subnets and decrements the TTL', () => {
    const sim = buildSimulation(TWO_LANS);
    const result = runCommand(sim, 'pc1', 'ping -c 2 10.0.2.20');
    expect(result.ok).toBe(true);
    expect(out(result)).toContain('64 bytes from 10.0.2.20: icmp_seq=1 ttl=63');
  });

  it('answers pings to its own interfaces with TTL 255', () => {
    const sim = buildSimulation(TWO_LANS);
    expect(out(runCommand(sim, 'pc1', 'ping -c 1 10.0.2.1'))).toContain('ttl=255');
  });

  it('follows static routes across routers', () => {
    const sim = buildSimulation({
      seed: 4,
      devices: [
        {
          kind: 'router',
          id: 'r1',
          interfaces: { 'Gi0/0': { ip: '10.0.1.1/24' }, 'Gi0/1': { ip: '192.168.12.1/30' } },
          routes: [{ network: '0.0.0.0/0', via: '192.168.12.2' }],
        },
        {
          kind: 'router',
          id: 'r2',
          interfaces: { 'Gi0/0': { ip: '10.0.2.1/24' }, 'Gi0/1': { ip: '192.168.12.2/30' } },
        },
        { kind: 'host', id: 'pc1', ip: '10.0.1.10/24', gateway: '10.0.1.1' },
        { kind: 'host', id: 'pc2', ip: '10.0.2.20/24', gateway: '10.0.2.1' },
      ],
      links: [
        { a: 'r1:Gi0/0', b: 'pc1:eth0' },
        { a: 'r1:Gi0/1', b: 'r2:Gi0/1' },
        { a: 'r2:Gi0/0', b: 'pc2:eth0' },
      ],
    });
    // r2 has no route back to 10.0.1.0/24 yet: requests arrive, replies cannot return.
    expect(runCommand(sim, 'pc1', 'ping -c 1 10.0.2.20').ok).toBe(false);
    expect(sim.router('r1').lookup(parseIpv4('10.0.2.20'))?.nextHop).toBe(
      parseIpv4('192.168.12.2'),
    );

    for (const line of ['conf t', 'ip route 10.0.1.0 255.255.255.0 192.168.12.1', 'end']) {
      expect(runCommand(sim, 'r2', line).ok).toBe(true);
    }
    expect(out(runCommand(sim, 'pc1', 'ping -c 1 10.0.2.20'))).toContain('ttl=62');
  });

  it('withdraws connected routes when an interface is shut down', () => {
    const sim = buildSimulation(TWO_LANS);
    const connected = (): number =>
      sim
        .router('r1')
        .routingTable()
        .filter((r) => r.source === 'connected').length;
    expect(connected()).toBe(2);
    runCommand(sim, 'r1', 'configure terminal');
    runCommand(sim, 'r1', 'interface gi0/1');
    expect(out(runCommand(sim, 'r1', 'shutdown'))).toContain(
      'Interface GigabitEthernet0/1, changed state to administratively down',
    );
    expect(connected()).toBe(1);
    expect(runCommand(sim, 'pc1', 'ping -c 1 10.0.2.20').ok).toBe(false);
  });

  it('starts unlisted interfaces shut down, like a new router', () => {
    const sim = buildSimulation(TWO_LANS);
    expect(sim.network.portStatus({ deviceId: 'r1', port: 'Gi0/2' })).toBe('disabled');
  });
});

describe('IOS command line', () => {
  it('moves between exec, config and interface modes', () => {
    const sim = buildSimulation(TWO_LANS);
    const prompt = (): string =>
      networkSnapshot(sim).devices.find((d) => d.id === 'r1')?.prompt ?? '';
    expect(prompt()).toBe('R1#');
    runCommand(sim, 'r1', 'conf t');
    expect(prompt()).toBe('R1(config)#');
    runCommand(sim, 'r1', 'int GigabitEthernet0/2');
    expect(prompt()).toBe('R1(config-if)#');
    runCommand(sim, 'r1', 'exit');
    expect(prompt()).toBe('R1(config)#');
    runCommand(sim, 'r1', 'int g0/2');
    runCommand(sim, 'r1', 'end');
    expect(prompt()).toBe('R1#');
  });

  it('configures an interface and shows it in every table', () => {
    const sim = buildSimulation({
      ...TWO_LANS,
      devices: [
        ...TWO_LANS.devices,
        { kind: 'switch', id: 'sw3' },
        { kind: 'host', id: 'pc3', ip: '10.0.3.30/24', gateway: '10.0.3.1' },
      ],
      links: [
        ...TWO_LANS.links,
        { a: 'r1:Gi0/2', b: 'sw3:Fa0/8' },
        { a: 'pc3:eth0', b: 'sw3:Fa0/1' },
      ],
    });
    for (const line of ['conf t', 'interface gi0/2', 'ip address 10.0.3.1 255.255.255.0']) {
      expect(runCommand(sim, 'r1', line).ok).toBe(true);
    }
    expect(out(runCommand(sim, 'r1', 'no shut'))).toContain('changed state to up');
    expect(out(runCommand(sim, 'r1', 'do sh ip int br'))).toMatch(
      /GigabitEthernet0\/2\s+10\.0\.3\.1\s+YES manual up\s+up/,
    );
    runCommand(sim, 'r1', 'end');
    expect(out(runCommand(sim, 'r1', 'show ip route'))).toContain(
      'C     10.0.3.0/24 is directly connected, GigabitEthernet0/2',
    );
    expect(out(runCommand(sim, 'r1', 'ping 10.0.3.30'))).toContain(
      'Success rate is 100 percent (5/5)',
    );
    expect(out(runCommand(sim, 'r1', 'show running-config'))).toContain(
      ' ip address 10.0.3.1 255.255.255.0',
    );
    expect(out(runCommand(sim, 'r1', 'show arp'))).toContain('10.0.3.30');
  });

  it('rejects bad input the way IOS does', () => {
    const sim = buildSimulation(TWO_LANS);
    expect(out(runCommand(sim, 'r1', 'shutdown'))).toContain('% Invalid input');
    runCommand(sim, 'r1', 'conf t');
    expect(out(runCommand(sim, 'r1', 'interface Serial0/0'))).toContain('% Invalid interface');
    runCommand(sim, 'r1', 'interface gi0/2');
    expect(out(runCommand(sim, 'r1', 'ip address 10.0.1.5 255.255.255.0'))).toMatch(
      /^% .*overlaps/,
    );
    expect(out(runCommand(sim, 'r1', 'ip address 10.0.9.1 255.0.255.0'))).toContain(
      'not a valid subnet mask',
    );
    expect(out(runCommand(sim, 'r1', 'e'))).toContain('Ambiguous');
  });

  it('reports pings with Cisco marks', () => {
    const sim = buildSimulation(TWO_LANS);
    expect(out(runCommand(sim, 'r1', 'ping 10.0.2.20'))).toContain('!!!!!');
    const failed = runCommand(sim, 'r1', 'ping 10.0.2.99');
    expect(failed.ok).toBe(false);
    expect(out(failed)).toContain('Success rate is 0 percent (0/5)');
    expect(out(runCommand(sim, 'r1', 'ping 172.16.0.1'))).toContain('UUUUU');
  });
});

describe('switching loops', () => {
  const LOOP: ScenarioSpec = {
    seed: 9,
    devices: [
      { kind: 'switch', id: 'sw1', name: 'SW1' },
      { kind: 'switch', id: 'sw2', name: 'SW2' },
      { kind: 'host', id: 'pc1', ip: '10.0.0.10/24' },
      { kind: 'host', id: 'pc2', ip: '10.0.0.20/24' },
    ],
    links: [
      { a: 'sw1:Fa0/7', b: 'sw2:Fa0/7' },
      { a: 'sw1:Fa0/8', b: 'sw2:Fa0/8' },
      { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
      { a: 'pc2:eth0', b: 'sw2:Fa0/1' },
    ],
  };

  it('melts down in a broadcast storm, and recovers once a redundant port is shut', () => {
    const sim = buildSimulation(LOOP);
    expect(grade(sim, [loopFree()]).passed).toBe(false);
    expect(out(runCommand(sim, 'pc1', 'ping -c 1 10.0.0.20'))).toContain('simulation paused');

    for (const line of ['conf t', 'int fa0/8', 'shutdown', 'end']) runCommand(sim, 'sw1', line);
    expect(out(runCommand(sim, 'sw1', 'show interfaces status'))).toMatch(/Fa0\/8\s+disabled/);
    sim.runFor(10_000);
    const report = grade(sim, [loopFree(), hostCanReach('pc1', '10.0.0.20')]);
    expect(report.results.filter((r) => !r.passed)).toEqual([]);
  });
});
