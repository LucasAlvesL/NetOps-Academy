import { describe, expect, it } from 'vitest';
import {
  aclApplied,
  dhcpLeased,
  dnsResolves,
  grade,
  httpServes,
  natTranslates,
  tcpPort,
} from '../grading/checks';
import { ScenarioSpec, buildSimulation } from '../scenario';
import { Simulation } from '../simulation';
import { promptFor, runCommand } from './cli';

/**
 * Office LAN 192.168.1.0/24 behind r1 (DHCP server + PAT), a DNS server on the LAN, and a web
 * server on the "internet" side (203.0.113.0/24).
 */
const OFFICE: ScenarioSpec = {
  seed: 7,
  devices: [
    { kind: 'switch', id: 'sw1' },
    { kind: 'host', id: 'pc1' },
    {
      kind: 'host',
      id: 'dns1',
      ip: '192.168.1.53/24',
      gateway: '192.168.1.1',
      services: [{ kind: 'dns', records: { 'web.example': '203.0.113.80' } }],
    },
    {
      kind: 'host',
      id: 'web',
      ip: '203.0.113.80/24',
      gateway: '203.0.113.1',
      services: [
        { kind: 'http', body: '<h1>Welcome</h1>' },
        { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
      ],
    },
    {
      kind: 'router',
      id: 'r1',
      interfaces: { 'Gi0/0': { ip: '192.168.1.1/24' }, 'Gi0/1': { ip: '203.0.113.1/24' } },
      config: [
        'ip dhcp excluded-address 192.168.1.1 192.168.1.99',
        'ip dhcp pool LAN',
        'network 192.168.1.0 255.255.255.0',
        'default-router 192.168.1.1',
        'dns-server 192.168.1.53',
        'exit',
        'access-list 1 permit 192.168.1.0 0.0.0.255',
        'interface Gi0/0',
        'ip nat inside',
        'interface Gi0/1',
        'ip nat outside',
        'exit',
        'ip nat inside source list 1 interface Gi0/1 overload',
      ],
    },
  ],
  links: [
    { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
    { a: 'dns1:eth0', b: 'sw1:Fa0/2' },
    { a: 'r1:Gi0/0', b: 'sw1:Fa0/3' },
    { a: 'r1:Gi0/1', b: 'web:eth0' },
  ],
};

function office(): Simulation {
  return buildSimulation(OFFICE);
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

function leased(): Simulation {
  const sim = office();
  run(sim, 'pc1', 'dhclient');
  return sim;
}

describe('host network commands', () => {
  it('dhclient leases the first non-excluded address with gateway and DNS', () => {
    const sim = office();
    const out = run(sim, 'pc1', 'dhclient');
    expect(out).toContain('bound to 192.168.1.100/24 -- renewal in 43200 seconds.');
    expect(out).toContain('gateway 192.168.1.1');
    expect(out).toContain('nameserver 192.168.1.53');
    expect(run(sim, 'r1', 'show ip dhcp binding').join('\n')).toMatch(
      /192\.168\.1\.100\s+\S+\s+LAN/,
    );
  });

  it('dhclient refuses a host with a static address, and -r releases a lease', () => {
    const sim = leased();
    expect(runCommand(sim, 'dns1', 'dhclient').output[0]).toMatch(/static address/);
    expect(run(sim, 'pc1', 'dhclient -r')[0]).toMatch(/^DHCPRELEASE of 192\.168\.1\.100/);
    expect(sim.host('pc1').address).toBeNull();
    expect(run(sim, 'r1', 'show ip dhcp binding')).toHaveLength(1);
  });

  it('nslookup answers known names and reports NXDOMAIN', () => {
    const sim = leased();
    expect(run(sim, 'pc1', 'nslookup web.example')).toContain('Address: 203.0.113.80');
    const missing = runCommand(sim, 'pc1', 'nslookup nope.example');
    expect(missing.ok).toBe(false);
    expect(missing.output.at(-1)).toBe("** server can't find nope.example: NXDOMAIN");
  });

  it('curl fetches a page by name through PAT', () => {
    const sim = leased();
    expect(run(sim, 'pc1', 'curl http://web.example/')).toEqual(['<h1>Welcome</h1>']);
    expect(run(sim, 'pc1', 'curl -i web.example')[0]).toBe('HTTP/1.1 200 OK');
    const nat = run(sim, 'r1', 'show ip nat translations');
    expect(nat.join('\n')).toMatch(
      /tcp\s+203\.0\.113\.1:\d+\s+192\.168\.1\.100:\d+\s+203\.0\.113\.80:80/,
    );
  });

  it('curl reports unknown hosts and closed ports', () => {
    const sim = leased();
    expect(runCommand(sim, 'pc1', 'curl http://nope.example/').output).toEqual([
      'curl: (6) Could not resolve host: nope.example',
    ]);
    expect(runCommand(sim, 'pc1', 'curl http://203.0.113.80:8080/').output[0]).toMatch(
      /^curl: \(7\) .*Connection refused$/,
    );
  });

  it('nc tests ports and reads banners', () => {
    const sim = leased();
    expect(run(sim, 'pc1', 'nc -z 203.0.113.80 22')).toEqual([
      'Connection to 203.0.113.80 22 port [tcp/ssh] succeeded!',
    ]);
    expect(run(sim, 'pc1', 'nc 203.0.113.80 22')).toContain('SSH-2.0-OpenSSH_9.6');
    expect(runCommand(sim, 'pc1', 'nc -z 203.0.113.80 23').output[0]).toMatch(/Connection refused/);
    expect(runCommand(sim, 'pc1', 'nc 203.0.113.80').ok).toBe(false);
  });

  it('traceroute lists each router hop', () => {
    const sim = leased();
    const out = run(sim, 'pc1', 'traceroute 203.0.113.80');
    expect(out.slice(1).map((l) => l.trim().split(/\s+/).slice(0, 2))).toEqual([
      ['1', '192.168.1.1'],
      ['2', '203.0.113.80'],
    ]);
  });

  it('ss lists listening services', () => {
    const sim = office();
    const out = run(sim, 'web', 'ss -tl').join('\n');
    expect(out).toMatch(/tcp\s+LISTEN\s+0\.0\.0\.0:80/);
    expect(out).toMatch(/tcp\s+LISTEN\s+0\.0\.0\.0:22/);
    expect(runCommand(sim, 'web', 'ss -x').ok).toBe(false);
  });
});

describe('router service commands', () => {
  it('an inbound ACL blocks SSH but not the web, and counts matches', () => {
    const sim = leased();
    run(
      sim,
      'r1',
      'configure terminal',
      'access-list 110 deny tcp any any eq 22',
      'access-list 110 permit ip any any',
      'interface Gi0/0',
      'ip access-group 110 in',
      'end',
    );
    expect(runCommand(sim, 'pc1', 'nc -z 203.0.113.80 22').ok).toBe(false);
    expect(run(sim, 'pc1', 'curl http://203.0.113.80/')).toEqual(['<h1>Welcome</h1>']);
    const acl = run(sim, 'r1', 'show access-lists');
    expect(acl).toContain('Extended IP access list 110');
    expect(acl.find((l) => l.includes('eq 22'))).toMatch(/\(\d+ match(es)?\)$/);
  });

  it('dhcp-config mode has its own prompt and exit returns to config', () => {
    const sim = office();
    run(sim, 'r1', 'configure terminal', 'ip dhcp pool GUEST');
    expect(promptFor(sim, 'r1')).toBe('r1(dhcp-config)#');
    run(sim, 'r1', 'exit');
    expect(promptFor(sim, 'r1')).toBe('r1(config)#');
  });

  it('rejects bad ACL, NAT and DHCP input with IOS-style errors', () => {
    const sim = office();
    run(sim, 'r1', 'configure terminal');
    expect(runCommand(sim, 'r1', 'access-list 300 permit any').output[0]).toMatch(/^% Access list/);
    expect(runCommand(sim, 'r1', 'access-list 10 allow any').ok).toBe(false);
    expect(sim.router('r1').accessList(10)).toBeUndefined();
    expect(runCommand(sim, 'r1', 'ip nat inside source list 1 interface Gi0/1').output[0]).toMatch(
      /overload/,
    );
    expect(
      runCommand(sim, 'r1', 'ip nat inside source static tcp 1.1.1.1 99999 2.2.2.2 80').ok,
    ).toBe(false);
    expect(runCommand(sim, 'r1', 'default-router 1.1.1.1').ok).toBe(false);
  });

  it('static port forwarding shows in the NAT table and can be removed', () => {
    const sim = office();
    run(
      sim,
      'r1',
      'configure terminal',
      'ip nat inside source static tcp 192.168.1.53 53 203.0.113.1 5353',
      'end',
    );
    expect(run(sim, 'r1', 'show ip nat translations')[1]).toMatch(
      /^tcp\s+203\.0\.113\.1:5353\s+192\.168\.1\.53:53\s+---/,
    );
    run(
      sim,
      'r1',
      'configure terminal',
      'no ip nat inside source static tcp 192.168.1.53 53 203.0.113.1 5353',
    );
    expect(run(sim, 'r1', 'do show ip nat translations')).toHaveLength(1);
  });

  it('running-config shows the DHCP, NAT and ACL configuration', () => {
    const config = run(office(), 'r1', 'show running-config');
    expect(config).toEqual(
      expect.arrayContaining([
        ' ip nat inside',
        ' ip nat outside',
        'ip dhcp excluded-address 192.168.1.1 192.168.1.99',
        'ip dhcp pool LAN',
        ' network 192.168.1.0 255.255.255.0',
        ' dns-server 192.168.1.53',
        'ip nat inside source list 1 interface GigabitEthernet0/1 overload',
        'access-list 1 permit 192.168.1.0 0.0.0.255',
      ]),
    );
  });
});

describe('scenario config and service checks', () => {
  it('reports the failing router config line', () => {
    expect(() =>
      buildSimulation({
        seed: 1,
        devices: [{ kind: 'router', id: 'r9', config: ['access-list 10 frobnicate'] }],
        links: [],
      }),
    ).toThrow(/r9 config "access-list 10 frobnicate"/);
  });

  it('service checks pass on a working network', () => {
    const sim = leased();
    run(sim, 'pc1', 'curl http://web.example/');
    const report = grade(sim, [
      dhcpLeased('pc1', '192.168.1.0/24'),
      dnsResolves('pc1', 'web.example', '203.0.113.80'),
      httpServes('pc1', '203.0.113.80', { contains: 'Welcome' }),
      tcpPort('pc1', '203.0.113.80', 22, 'open'),
      tcpPort('pc1', '203.0.113.80', 23, 'closed'),
      natTranslates('r1', '192.168.1.100'),
    ]);
    expect(report.results.filter((r) => !r.passed)).toEqual([]);
  });

  it('service checks explain failures without giving the fix', () => {
    const failing = grade(office(), [
      dhcpLeased('pc1'),
      dnsResolves('dns1', 'web.example'),
      aclApplied('r1', 'Gi0/0', 'in'),
      httpServes('dns1', '203.0.113.80', { contains: 'Goodbye' }),
    ]);
    expect(failing.results.map((r) => [r.passed, r.observed])).toEqual([
      [false, 'pc1 has no DHCP lease'],
      [false, 'dns1 has no DNS server configured'],
      [false, 'Gi0/0 has no inbound access list'],
      [false, 'the server answered "200 OK" with a different page'],
    ]);
  });
});

describe('service control and resolver commands', () => {
  it('systemctl stops and starts a service, accepting common names', () => {
    const sim = leased();
    run(sim, 'web', 'systemctl stop nginx');
    expect(runCommand(sim, 'pc1', 'curl http://203.0.113.80/').output[0]).toMatch(
      /Connection refused/,
    );
    expect(runCommand(sim, 'web', 'systemctl status http').output[1]).toContain('inactive (dead)');
    run(sim, 'web', 'systemctl start http');
    expect(run(sim, 'pc1', 'curl http://203.0.113.80/')).toEqual(['<h1>Welcome</h1>']);
    expect(runCommand(sim, 'web', 'systemctl start mysql').output).toEqual([
      'Unit mysql.service could not be found.',
    ]);
  });

  it('a scenario service can start stopped', () => {
    const sim = buildSimulation({
      ...OFFICE,
      devices: OFFICE.devices.map((d) =>
        d.id === 'web' && d.kind === 'host'
          ? { ...d, services: [{ kind: 'http' as const, body: 'up', stopped: true }] }
          : d,
      ),
    });
    expect(run(sim, 'web', 'systemctl list-units')[0]).toMatch(/^http\.service\s+inactive/);
    expect(run(sim, 'web', 'ss -tl')).toHaveLength(1);
  });

  it('resolvectl sets the DNS server used by nslookup', () => {
    const sim = office();
    run(sim, 'pc1', 'ip addr add 192.168.1.10/24 dev eth0');
    expect(runCommand(sim, 'pc1', 'nslookup web.example').output[0]).toMatch(/no nameserver/);
    run(sim, 'pc1', 'resolvectl dns eth0 192.168.1.53');
    expect(run(sim, 'pc1', 'resolvectl status')[1]).toBe('    DNS Servers: 192.168.1.53');
    expect(run(sim, 'pc1', 'nslookup web.example')).toContain('Address: 203.0.113.80');
    expect(runCommand(sim, 'pc1', 'resolvectl dns eth1 1.1.1.1').ok).toBe(false);
    expect(runCommand(sim, 'pc1', 'resolvectl dns eth0 nope').ok).toBe(false);
  });
});

describe('sleep', () => {
  it('advances simulated time and validates its argument', () => {
    const sim = office();
    const before = sim.now;
    run(sim, 'pc1', 'sleep 5');
    expect(sim.now - before).toBe(5_000);
    expect(runCommand(sim, 'pc1', 'sleep').ok).toBe(false);
    expect(runCommand(sim, 'pc1', 'sleep 61').output[0]).toMatch(/at most 60/);
  });
});
