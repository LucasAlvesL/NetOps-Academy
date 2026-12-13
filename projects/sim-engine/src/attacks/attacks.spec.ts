import { describe, expect, it } from 'vitest';
import { runCommand } from '../cli/cli';
import { idsSensor } from '../defense/ids';
import {
  arpGenuine,
  dnsResolves,
  grade,
  idsAlerted,
  leasedFrom,
  portSecured,
} from '../grading/checks';
import { DeviceSpec, ScenarioSpec, buildSimulation } from '../scenario';
import { Simulation } from '../simulation';
import { networkSnapshot } from '../snapshot';
import { AttackSpec, attacksIn, describeAttack } from './attacks';

/**
 * Office LAN 192.168.1.0/24: pc1, a DNS server, router r1 (gateway, DHCP), a server, the
 * attacker "mallory" on Fa0/5, an IDS sensor watching the server, and pc2 without an address.
 */
function office(
  options: {
    attacks?: AttackSpec[];
    routerConfig?: string[];
    switchConfig?: string[];
  } = {},
): Simulation {
  const devices: DeviceSpec[] = [
    { kind: 'switch', id: 'sw1', config: options.switchConfig },
    { kind: 'host', id: 'pc1', ip: '192.168.1.10/24', gateway: '192.168.1.1', dns: '192.168.1.53' },
    {
      kind: 'host',
      id: 'dns1',
      ip: '192.168.1.53/24',
      services: [{ kind: 'dns', records: { 'bank.example': '192.168.1.80' } }],
    },
    {
      kind: 'router',
      id: 'r1',
      interfaces: { 'Gi0/0': { ip: '192.168.1.1/24' } },
      config: options.routerConfig,
    },
    {
      kind: 'host',
      id: 'srv',
      ip: '192.168.1.80/24',
      services: [
        { kind: 'http', body: 'bank' },
        { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
      ],
    },
    { kind: 'host', id: 'mallory', ip: '192.168.1.66/24' },
    {
      kind: 'host',
      id: 'sensor',
      ip: '192.168.1.99/24',
      ids: {
        watch: ['srv'],
        rules: [
          'alert tcp any any -> any any (msg:"Possible port scan"; flags:S; detection_filter:track by_src, count 5, seconds 10; sid:1000001;)',
        ],
      },
    },
    { kind: 'host', id: 'pc2' },
  ];
  const spec: ScenarioSpec = {
    seed: 11,
    devices,
    links: [
      { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
      { a: 'dns1:eth0', b: 'sw1:Fa0/2' },
      { a: 'r1:Gi0/0', b: 'sw1:Fa0/3' },
      { a: 'srv:eth0', b: 'sw1:Fa0/4' },
      { a: 'mallory:eth0', b: 'sw1:Fa0/5' },
      { a: 'sensor:eth0', b: 'sw1:Fa0/6' },
      { a: 'pc2:eth0', b: 'sw1:Fa0/7' },
    ],
    attacks: options.attacks,
  };
  return buildSimulation(spec);
}

function run(sim: Simulation, device: string, ...lines: string[]): string[] {
  let output: string[] = [];
  for (const line of lines) {
    const result = runCommand(sim, device, line);
    output = [...result.output];
    if (!result.ok) throw new Error(`${device}> ${line}: ${output.join(' | ')}`);
  }
  return output;
}

function wait(sim: Simulation, ms: number): void {
  sim.runUntil(() => false, ms);
}

const ARP_SPOOF: AttackSpec = {
  kind: 'arp-spoof',
  from: 'mallory',
  victim: 'pc1',
  impersonate: '192.168.1.1',
  startMs: 500,
  intervalMs: 1_000,
  count: 5,
};

describe('ARP spoofing', () => {
  it('poisons the victim once it knows the gateway, and leaves evidence in the capture', () => {
    const sim = office({ attacks: [ARP_SPOOF] });
    run(sim, 'pc1', 'ping -c 1 192.168.1.1');
    wait(sim, 6_000);
    const mallory = sim.host('mallory').mac;
    expect(grade(sim, [arpGenuine('pc1', '192.168.1.1', 'poisoned')]).passed).toBe(true);
    expect(run(sim, 'pc1', 'ip neigh').join('\n')).toContain(
      `192.168.1.1 dev eth0 lladdr ${mallory}`,
    );
    expect(runCommand(sim, 'pc1', 'ping -c 1 192.168.1.1').ok).toBe(false);
    const dump = run(sim, 'pc1', 'tcpdump -e arp');
    expect(dump.some((l) => l.includes(`ARP, Reply 192.168.1.1 is-at ${mallory}`))).toBe(true);
    expect(attacksIn(sim)[0]).toMatchObject({ framesSent: 5, startedAt: 500 });
  });

  it('a permanent ARP entry defeats it', () => {
    const sim = office({ attacks: [ARP_SPOOF] });
    const gatewayMac = sim.router('r1').interfaceList()[0]!.mac;
    run(sim, 'pc1', `ip neigh add 192.168.1.1 lladdr ${gatewayMac} dev eth0 nud permanent`);
    wait(sim, 6_000);
    expect(run(sim, 'pc1', 'ip neigh')).toContain(
      `192.168.1.1 dev eth0 lladdr ${gatewayMac} PERMANENT`,
    );
    expect(run(sim, 'pc1', 'ping -c 1 192.168.1.1').at(-1)).toMatch(/1 received/);
    const report = grade(sim, [arpGenuine('pc1', '192.168.1.1')]);
    expect(report.results[0]).toMatchObject({
      passed: true,
      observed: `pc1 maps 192.168.1.1 to ${gatewayMac} (r1)`,
    });
    run(sim, 'pc1', 'ip neigh flush all');
    expect(run(sim, 'pc1', 'ip neigh')).toHaveLength(1);
    run(sim, 'pc1', 'ip neigh del 192.168.1.1 dev eth0');
    expect(runCommand(sim, 'pc1', 'ip neigh del 192.168.1.1 dev eth0').ok).toBe(false);
  });
});

describe('port scan and IDS', () => {
  const SCAN: AttackSpec = {
    kind: 'port-scan',
    from: 'mallory',
    target: '192.168.1.80',
    ports: [20, 21, 22, 23, 25, 80, 443, 3389],
    startMs: 100,
  };

  it('finds the open ports and trips the scan rule, while normal use does not', () => {
    const sim = office({ attacks: [SCAN] });
    run(sim, 'pc1', 'curl http://192.168.1.80/');
    wait(sim, 5_000);
    expect(attacksIn(sim)[0]?.openPorts).toEqual([22, 80]);
    const report = grade(sim, [
      idsAlerted('sensor', { sid: 1000001, src: '192.168.1.66' }),
      idsAlerted('sensor', { src: '192.168.1.10' }, 'none'),
    ]);
    expect(report.passed).toBe(true);
    const alerts = run(sim, 'sensor', 'ids alerts');
    expect(alerts).toHaveLength(3); // probes 6, 7 and 8 exceed the count of 5
    expect(alerts[0]).toMatch(/Possible port scan .* 192\.168\.1\.66:\d+ -> 192\.168\.1\.80:80$/);
  });

  it('the sensor sees its tap: tcpdump and flows show the scanner', () => {
    const sim = office({ attacks: [SCAN] });
    wait(sim, 5_000);
    const syns = run(sim, 'sensor', 'tcpdump -c 50 src 192.168.1.66 and tcp');
    expect(syns[0]).toBe('tcpdump: listening on tap (srv), showing the last 50 matching frames');
    expect(syns.at(-1)).toMatch(/^\d+ packets shown/);
    const flows = run(sim, 'sensor', 'flows tcp');
    expect(flows[3]).toMatch(/^192\.168\.1\.66\s+\d+/); // busiest talker
    // pc1 sees none of it: switched traffic does not reach its port.
    expect(run(sim, 'pc1', 'tcpdump tcp').at(-1)).toBe('0 packets shown (0 matched the filter)');
  });

  it('students manage rules from the sensor console', () => {
    const sim = office();
    expect(
      run(
        sim,
        'sensor',
        'ids add alert tcp any any -> any 22 (msg:"SSH"; flags:S; sid:2000001;)',
      )[0],
    ).toMatch(/sid 2000001/);
    run(sim, 'pc1', 'nc -z 192.168.1.80 22');
    expect(run(sim, 'sensor', 'ids alerts')[0]).toMatch(/\[1:2000001:1\] SSH/);
    expect(run(sim, 'sensor', 'ids rules')).toHaveLength(2);
    run(sim, 'sensor', 'ids del 2000001', 'ids clear');
    expect(run(sim, 'sensor', 'ids alerts')).toEqual(['No alerts.']);
    expect(runCommand(sim, 'sensor', 'ids add alert tcp any any').output[0]).toMatch(
      /ERROR: bad rule/,
    );
    expect(runCommand(sim, 'pc1', 'ids rules').output[0]).toMatch(/not an IDS sensor/);
    expect(runCommand(sim, 'pc1', 'tcpdump port').ok).toBe(false);
    expect(idsSensor(sim, 'pc1')).toBeUndefined();
  });
});

describe('DHCP attacks', () => {
  const SMALL_POOL = [
    'ip dhcp excluded-address 192.168.1.1 192.168.1.249',
    'ip dhcp pool LAN',
    'network 192.168.1.0 255.255.255.0',
    'default-router 192.168.1.1',
  ];
  const STARVE: AttackSpec = { kind: 'dhcp-starvation', from: 'mallory', count: 10, startMs: 100 };

  it('starvation empties the pool so a real client gets nothing', () => {
    const sim = office({ attacks: [STARVE], routerConfig: SMALL_POOL });
    wait(sim, 2_000);
    expect(run(sim, 'r1', 'show ip dhcp binding')).toHaveLength(6); // header + 5 fake leases
    const result = runCommand(sim, 'pc2', 'dhclient');
    expect(result.ok).toBe(false);
    expect(result.output.at(-1)).toBe('No DHCPOFFERS received.');
  });

  it('port security err-disables the attacker port and protects the pool', () => {
    const sim = office({
      attacks: [STARVE],
      routerConfig: SMALL_POOL,
      switchConfig: ['interface Fa0/5', 'switchport port-security'],
    });
    wait(sim, 2_000);
    expect(run(sim, 'pc2', 'dhclient').join('\n')).toMatch(/bound to 192\.168\.1\.25\d\/24/);
    expect(run(sim, 'sw1', 'show interfaces status')).toContain('Fa0/5     err-disabled 1');
    const view = networkSnapshot(sim);
    expect(
      view.devices.find((d) => d.id === 'sw1')?.ports.find((p) => p.name === 'Fa0/5')?.status,
    ).toBe('err-disabled');
    expect(view.links.find((l) => l.b === 'sw1:Fa0/5' || l.a === 'sw1:Fa0/5')).toMatchObject({
      up: false,
      errDisabled: true,
    });
    expect(run(sim, 'sw1', 'show port-security interface Fa0/5')).toEqual(
      expect.arrayContaining([
        'Port Status                : Secure-shutdown',
        'Security Violation Count   : 1',
      ]),
    );
    expect(grade(sim, [portSecured('sw1', 'Fa0/5', 1)]).passed).toBe(true);
    // shutdown / no shutdown recovers the port.
    run(sim, 'sw1', 'configure terminal', 'interface Fa0/5', 'shutdown', 'no shutdown', 'end');
    expect(run(sim, 'sw1', 'show interfaces status')).toContain('Fa0/5     connected    1');
  });

  it('a rogue DHCP server hands out itself as gateway', () => {
    const sim = office({
      attacks: [
        {
          kind: 'rogue-dhcp',
          from: 'mallory',
          network: '192.168.1.0/24',
          gateway: '192.168.1.66',
          dns: '192.168.1.66',
        },
      ],
    });
    expect(run(sim, 'pc2', 'dhclient')).toContain('gateway 192.168.1.66');
    expect(grade(sim, [leasedFrom('pc2', '192.168.1.1')]).results[0]?.observed).toMatch(
      /from 192\.168\.1\.66$/,
    );
  });
});

describe('DNS spoofing', () => {
  it('an on-path attacker wins the race with a forged answer', () => {
    const sim = office({
      attacks: [
        { kind: 'dns-spoof', from: 'mallory', name: 'bank.example', answer: '192.168.1.66' },
      ],
    });
    wait(sim, 10);
    expect(run(sim, 'pc1', 'nslookup bank.example')).toContain('Address: 192.168.1.66');
    expect(grade(sim, [dnsResolves('pc1', 'bank.example', '192.168.1.80')]).passed).toBe(false);
    // Both answers are on the wire: the forged one arrived first.
    const answers = run(sim, 'pc1', 'tcpdump udp port 53').filter((l) =>
      l.includes('192.168.1.10.40000: UDP, DNS response'),
    );
    expect(answers.map((l) => l.split(' A ').at(-1))).toEqual(['192.168.1.66', '192.168.1.80']);
  });
});

describe('attack specs', () => {
  it('describes attacks and validates them', () => {
    expect(describeAttack(ARP_SPOOF)).toBe('mallory claims 192.168.1.1 in ARP replies to pc1');
    expect(() => office({ attacks: [{ ...ARP_SPOOF, from: 'ghost' }] })).toThrow(/ghost/);
    expect(() => office({ attacks: [{ ...ARP_SPOOF, count: 0 }] })).toThrow(/count/);
    expect(() =>
      office({
        attacks: [{ kind: 'port-scan', from: 'mallory', target: '192.168.1.80', ports: [] }],
      }),
    ).toThrow(/1-200 ports/);
  });

  it('port-security commands reject bad input', () => {
    const sim = office();
    run(sim, 'sw1', 'configure terminal', 'interface Fa0/5');
    expect(runCommand(sim, 'sw1', 'switchport port-security maximum 0').output[0]).toMatch(/1-64/);
    expect(runCommand(sim, 'sw1', 'switchport port-security violation explode').ok).toBe(false);
    run(sim, 'sw1', 'switchport port-security mac-address 0200.0000.0001');
    expect(
      runCommand(sim, 'sw1', 'switchport port-security mac-address 0200.0000.0002').output[0],
    ).toMatch(/maximum limit/);
  });
});
