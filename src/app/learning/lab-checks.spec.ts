import { runCommand } from '@netops/sim-engine';
import { LabStep } from './mission.model';
import { gradeLab, runCommands, startLab, toEngineCheck } from './lab-checks';

const lab: LabStep = {
  kind: 'lab',
  id: 'lab',
  conceptId: 'c',
  title: 'Test lab',
  objective: '',
  scenario: {
    seed: 1,
    devices: [
      { kind: 'switch', id: 'sw1' },
      { kind: 'host', id: 'pc1', ip: '10.0.0.10/24' },
      { kind: 'host', id: 'pc2', ip: '10.0.0.20/24' },
    ],
    links: [
      { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
      { a: 'pc2:eth0', b: 'sw1:Fa0/2' },
    ],
  },
  consoles: ['pc1'],
  checks: [
    { type: 'reach', from: 'pc1', to: '10.0.0.20', description: 'pc1 reaches pc2' },
    { type: 'arp-entry', host: 'pc1', ip: '10.0.0.20', owner: 'pc2', description: 'pc1 knows pc2' },
    {
      type: 'mac-learned',
      switchId: 'sw1',
      host: 'pc2',
      port: 'Fa0/2',
      description: 'sw1 knows pc2',
    },
    { type: 'host-gateway', host: 'pc1', gateway: '10.0.0.1', description: 'pc1 has a gateway' },
  ],
  hints: ['', '', ''],
  solution: [],
  difficulty: 'easy',
  tags: ['switching'],
  minutes: 5,
  story: 'Test lab story.',
  writeup: 'Test lab write-up.',
};

describe('lab checks', () => {
  it('grades with content descriptions and numbered ids', () => {
    const report = gradeLab(startLab(lab), lab);
    expect(report.results.map((r) => [r.id, r.description, r.passed])).toEqual([
      ['check-1', 'pc1 reaches pc2', true],
      ['check-2', 'pc1 knows pc2', true],
      ['check-3', 'sw1 knows pc2', true],
      ['check-4', 'pc1 has a gateway', false],
    ]);
    expect(report.score).toBe(0.75);
  });

  it('runs commands in order and reports the first failure', () => {
    const sim = startLab(lab);
    expect(
      runCommands(sim, [{ device: 'pc1', command: 'ip route add default via 10.0.0.1' }]),
    ).toBeNull();
    expect(gradeLab(sim, lab).passed).toBe(true);
    const bad = { device: 'pc1', command: 'ip bogus' };
    expect(runCommands(sim, [bad])).toBe(bad);
    expect(runCommand(sim, 'pc1', 'ip route').ok).toBe(true);
  });

  it('maps the service check types and grades them by network state', () => {
    const serviceLab: LabStep = {
      ...lab,
      scenario: {
        seed: 3,
        devices: [
          { kind: 'switch', id: 'sw1' },
          { kind: 'host', id: 'pc1', ip: '10.0.0.10/24', dns: '10.0.0.53' },
          {
            kind: 'host',
            id: 'srv',
            ip: '10.0.0.53/24',
            services: [
              { kind: 'dns', records: { 'intranet.local': '10.0.0.53' } },
              { kind: 'http', body: 'intranet home' },
            ],
          },
        ],
        links: [
          { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
          { a: 'srv:eth0', b: 'sw1:Fa0/2' },
        ],
      },
      checks: [
        {
          type: 'tcp-port',
          from: 'pc1',
          to: '10.0.0.53',
          port: 80,
          expect: 'open',
          description: 'a',
        },
        {
          type: 'tcp-port',
          from: 'pc1',
          to: '10.0.0.53',
          port: 23,
          expect: 'closed',
          description: 'b',
        },
        { type: 'http', from: 'pc1', to: '10.0.0.53', contains: 'intranet', description: 'c' },
        {
          type: 'dns-resolves',
          host: 'pc1',
          name: 'intranet.local',
          ip: '10.0.0.53',
          description: 'd',
        },
        { type: 'dhcp-leased', host: 'pc1', description: 'e' },
      ],
    };
    const report = gradeLab(startLab(serviceLab), serviceLab);
    expect(report.results.map((r) => r.passed)).toEqual([true, true, true, true, false]);
    expect(
      toEngineCheck(
        { type: 'acl-applied', routerId: 'r1', port: 'Gi0/0', direction: 'in', description: 'f' },
        5,
      ).id,
    ).toBe('check-6');
    expect(
      toEngineCheck(
        { type: 'nat-translates', routerId: 'r1', insideIp: '10.0.0.10', description: 'g' },
        6,
      ).id,
    ).toBe('check-7');
  });

  it('maps the security check types', () => {
    const securityLab: LabStep = {
      ...lab,
      scenario: {
        seed: 4,
        devices: [
          { kind: 'switch', id: 'sw1', config: ['interface Fa0/2', 'switchport port-security'] },
          { kind: 'host', id: 'pc1', ip: '10.0.0.10/24' },
          { kind: 'host', id: 'pc2', ip: '10.0.0.20/24' },
          {
            kind: 'host',
            id: 'ids1',
            ip: '10.0.0.99/24',
            ids: { rules: ['alert icmp any any -> any any (msg:"ping"; sid:1000001;)'] },
          },
        ],
        links: [
          { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
          { a: 'pc2:eth0', b: 'sw1:Fa0/2' },
          { a: 'ids1:eth0', b: 'sw1:Fa0/3' },
        ],
      },
      checks: [
        { type: 'arp-genuine', host: 'pc1', ip: '10.0.0.20', description: 'a' },
        { type: 'ids-alert', sensor: 'ids1', sid: 1000001, description: 'b' },
        { type: 'port-security', switchId: 'sw1', port: 'Fa0/2', maximum: 1, description: 'c' },
        { type: 'dhcp-server', host: 'pc1', server: '10.0.0.1', description: 'd' },
      ],
    };
    const sim = startLab(securityLab);
    expect(runCommand(sim, 'pc1', 'ping -c 1 10.0.0.20').ok).toBe(true);
    const report = gradeLab(sim, securityLab);
    expect(report.results.map((r) => r.passed)).toEqual([true, true, true, false]);
  });
});
