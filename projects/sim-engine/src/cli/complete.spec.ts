import { describe, expect, it } from 'vitest';
import { ScenarioSpec, buildSimulation } from '../scenario';
import { Simulation } from '../simulation';
import { completeCommand, runCommand } from './cli';
import { HOST_ENTRIES, IDS_ENTRIES } from './host-completion';
import { iosEntries } from './ios';
import { ROUTER_COMMANDS } from './router-commands';
import { SWITCH_COMMANDS } from './switch-commands';
import { splitHelp, splitLine } from './complete';

const NET: ScenarioSpec = {
  seed: 3,
  devices: [
    { kind: 'host', id: 'pc1', ip: '10.0.0.10/24', gateway: '10.0.0.1' },
    { kind: 'switch', id: 'sw1', ports: 4 },
    { kind: 'router', id: 'r1', interfaces: { 'Gi0/0': { ip: '10.0.0.1/24' }, 'Gi0/1': {} } },
  ],
  links: [
    { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
    { a: 'r1:Gi0/0', b: 'sw1:Fa0/2' },
  ],
};

function net(): Simulation {
  return buildSimulation(NET);
}

const labels = (sim: Simulation, device: string, line: string): string[] =>
  completeCommand(sim, device, line).candidates.map((c) => c.label);

describe('command completion', () => {
  it('splits a line into finished tokens and the word being typed', () => {
    expect(splitLine('show ip ')).toEqual({ tokens: ['show', 'ip'], partial: '' });
    expect(splitLine('sh ip in')).toEqual({ tokens: ['sh', 'ip'], partial: 'in' });
    expect(splitLine('')).toEqual({ tokens: [], partial: '' });
    expect(splitHelp('show ip route                      the routing table')).toEqual({
      usage: 'show ip route',
      summary: 'the routing table',
    });
  });

  it('describes every command with a usage line and a summary', () => {
    const sim = net();
    const router = sim.device('r1');
    const sw = sim.device('sw1');
    for (const mode of ['exec', 'config', 'config-if', 'dhcp-config'] as const) {
      for (const e of [
        ...iosEntries(router, mode, ROUTER_COMMANDS),
        ...iosEntries(sw, mode, SWITCH_COMMANDS),
      ]) {
        expect(e.usage.length, e.pattern.join(' ')).toBeGreaterThan(0);
      }
    }
    for (const command of [...ROUTER_COMMANDS, ...SWITCH_COMMANDS].filter((c) => c.help)) {
      expect(splitHelp(command.help ?? '').summary, command.help).not.toBe('');
    }
    for (const e of [...HOST_ENTRIES, ...IDS_ENTRIES]) {
      expect(e.summary, e.usage).not.toBe('');
    }
  });

  it('knows every host command the shell accepts', () => {
    const sim = net();
    const names = new Set(HOST_ENTRIES.map((e) => e.pattern[0]));
    for (const name of names) {
      const output = runCommand(sim, 'pc1', name ?? '').output.join(' ');
      expect(output, name).not.toContain('command not found');
    }
    for (const name of ['nc', 'curl', 'ping', 'traceroute', 'tcpdump', 'systemctl']) {
      expect(names.has(name), name).toBe(true);
    }
  });

  it('completes host commands word by word, with arguments shown but not inserted', () => {
    const sim = net();
    expect(completeCommand(sim, 'pc1', 'tr').common).toBe('aceroute ');
    expect(labels(sim, 'pc1', 'ip ')).toEqual(['addr', 'neigh', 'route']);
    expect(labels(sim, 'pc1', 'ip route add ')).toEqual(['default']);
    const gateway = completeCommand(sim, 'pc1', 'ip route add default via ');
    expect(gateway.candidates).toEqual([
      expect.objectContaining({
        kind: 'argument',
        label: '<ip>',
        usage: 'ip route add default via <ip>',
      }),
    ]);
    expect(gateway.common).toBe('');
    expect(labels(sim, 'pc1', 'ids ')).toEqual([]);
  });

  it('follows the IOS mode, abbreviations and interface names', () => {
    const sim = net();
    expect(labels(sim, 'r1', 'sh')).toEqual(['show']);
    expect(completeCommand(sim, 'r1', 'sh').common).toBe('ow ');
    expect(labels(sim, 'r1', 'sh ip ')).toEqual(
      expect.arrayContaining(['interface', 'route', 'nat', 'dhcp']),
    );
    expect(labels(sim, 'r1', 'ip address ')).toEqual([]);

    runCommand(sim, 'r1', 'configure terminal');
    expect(labels(sim, 'r1', 'ip ')).toEqual(expect.arrayContaining(['route', 'nat', 'dhcp']));
    expect(labels(sim, 'r1', 'interface G')).toEqual(expect.arrayContaining(['Gi0/0', 'Gi0/1']));
    expect(completeCommand(sim, 'r1', 'interface G').common).toBe('i0/');
    expect(labels(sim, 'r1', 'do sh')).toEqual(['show']);

    runCommand(sim, 'r1', 'interface Gi0/1');
    const address = completeCommand(sim, 'r1', 'ip address ');
    expect(address.candidates.map((c) => c.label)).toEqual(['<ip>']);
    expect(address.candidates[0]?.usage).toBe('ip address <ip> <mask>');
    expect(labels(sim, 'r1', 'no shutdown ')).toEqual(['<cr>']);
  });

  it('answers IOS context help with ?', () => {
    const sim = net();
    const show = runCommand(sim, 'sw1', 'show ?');
    expect(show.ok).toBe(true);
    expect(show.output.join('\n')).toMatch(/mac\s+MAC addresses learned on each port/);
    expect(runCommand(sim, 'sw1', 'sh?').output.join('\n')).toContain('show');
    expect(runCommand(sim, 'sw1', 'xyz ?').output).toEqual(['% Unrecognized command']);
    expect(runCommand(sim, 'sw1', '?').output[0]).toBe('Exec commands:');
  });
});
