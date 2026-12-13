import { describe, expect, it } from 'vitest';
import { formatMacCisco } from '../addressing/mac';
import { SimError } from '../errors';
import { lan } from '../testing/lan';
import { MAX_COMMAND_LENGTH, runCommand } from './cli';

describe('runCommand: basics', () => {
  it('ignores blank lines and rejects absurdly long ones', () => {
    const sim = lan();
    expect(runCommand(sim, 'pc1', '   ')).toEqual({ ok: true, output: [] });
    expect(runCommand(sim, 'pc1', 'x'.repeat(MAX_COMMAND_LENGTH + 1)).ok).toBe(false);
  });

  it('reports unknown commands without crashing', () => {
    const sim = lan();
    expect(runCommand(sim, 'pc1', 'rm -rf /').output[0]).toMatch(/^rm: command not found/);
    expect(runCommand(sim, 'sw1', 'reload').output[0]).toMatch(/Invalid input/);
  });

  it('throws for an unknown device (a programming error, not a student error)', () => {
    expect(() => runCommand(lan(), 'ghost', 'help')).toThrow(SimError);
  });

  it('lists commands with help', () => {
    const sim = lan();
    expect(runCommand(sim, 'pc1', 'help').output.join('\n')).toContain('ip route add default via');
    expect(runCommand(sim, 'sw1', '?').output.join('\n')).toContain('show mac address-table');
  });
});

describe('host commands', () => {
  it('shows the interface with ip addr, including link state', () => {
    const sim = lan();
    const out = runCommand(sim, 'pc1', 'ip addr').output;
    expect(out[0]).toContain('state UP');
    expect(out[1]).toContain(sim.host('pc1').mac);
    expect(out[2]).toBe('    inet 10.0.0.10/24 brd 10.0.0.255 scope global eth0');

    const link = sim.network.linkAt({ deviceId: 'pc1', port: 'eth0' });
    sim.network.setLinkUp(link?.id ?? '', false);
    expect(runCommand(sim, 'pc1', 'ip a').output[0]).toContain('NO-CARRIER');
  });

  it('changes addresses with ip addr add/del, like Linux', () => {
    const sim = lan();
    expect(runCommand(sim, 'pc1', 'ip addr add 10.0.0.11/24 dev eth0').output[0]).toBe(
      'RTNETLINK answers: File exists',
    );
    expect(runCommand(sim, 'pc1', 'ip addr del 10.0.0.99/24 dev eth0').ok).toBe(false);
    expect(runCommand(sim, 'pc1', 'ip addr del 10.0.0.10/24 dev eth0').ok).toBe(true);
    expect(sim.host('pc1').address).toBeNull();

    expect(runCommand(sim, 'pc1', 'ip addr add 10.0.0.11/24').output[0]).toMatch(
      /"dev" argument is required/,
    );
    expect(runCommand(sim, 'pc1', 'ip addr add 10.0.0.11/24 dev eth1').output[0]).toMatch(
      /Cannot find device "eth1"/,
    );
    expect(runCommand(sim, 'pc1', 'ip addr add 10.0.0.300/24 dev eth0').output[0]).toMatch(
      /not a valid IPv4 address/,
    );
    expect(runCommand(sim, 'pc1', 'ip addr add 10.0.0.11/24 dev eth0').ok).toBe(true);
    expect(runCommand(sim, 'pc1', 'ip addr').output[2]).toContain('10.0.0.11/24');
  });

  it('manages the default route', () => {
    const sim = lan();
    expect(runCommand(sim, 'pc1', 'ip route').output).toEqual([
      '10.0.0.0/24 dev eth0 proto kernel scope link src 10.0.0.10',
    ]);
    expect(runCommand(sim, 'pc1', 'ip route add default via 192.168.1.1').output[0]).toMatch(
      /Nexthop has invalid gateway/,
    );
    expect(runCommand(sim, 'pc1', 'ip route add default via 10.0.0.1').ok).toBe(true);
    expect(runCommand(sim, 'pc1', 'ip route add default via 10.0.0.2').output[0]).toBe(
      'RTNETLINK answers: File exists',
    );
    expect(runCommand(sim, 'pc1', 'ip r').output[0]).toBe('default via 10.0.0.1 dev eth0');
    expect(runCommand(sim, 'pc1', 'ip route del default').ok).toBe(true);
    expect(runCommand(sim, 'pc1', 'ip route del default').output[0]).toBe(
      'RTNETLINK answers: No such process',
    );
  });

  it('pings with Linux-style output and statistics', () => {
    const sim = lan();
    const result = runCommand(sim, 'pc1', 'ping -c 2 10.0.0.20');
    expect(result.ok).toBe(true);
    expect(result.output).toEqual([
      'PING 10.0.0.20 (10.0.0.20) 56(84) bytes of data.',
      '64 bytes from 10.0.0.20: icmp_seq=1 ttl=64 time=8.0 ms',
      '64 bytes from 10.0.0.20: icmp_seq=2 ttl=64 time=4.0 ms',
      '',
      '--- 10.0.0.20 ping statistics ---',
      '2 packets transmitted, 2 received, 0% packet loss',
    ]);
  });

  it('reports unreachable hosts the way Linux does', () => {
    const sim = lan();
    const result = runCommand(sim, 'pc1', 'ping -c 1 10.0.0.99');
    expect(result.ok).toBe(false);
    expect(result.output).toContain('From 10.0.0.10 icmp_seq=1 Destination Host Unreachable');
    expect(result.output.at(-1)).toBe(
      '1 packets transmitted, 0 received, +1 errors, 100% packet loss',
    );
    expect(runCommand(sim, 'pc1', 'ping 8.8.8.8').output).toEqual([
      'ping: connect: Network is unreachable',
    ]);
  });

  it('validates ping arguments', () => {
    const sim = lan();
    expect(runCommand(sim, 'pc1', 'ping').output[0]).toMatch(/Destination address required/);
    expect(runCommand(sim, 'pc1', 'ping fileserver').output[0]).toMatch(
      /Name or service not known/,
    );
    expect(runCommand(sim, 'pc1', 'ping -c 99 10.0.0.20').output[0]).toMatch(/between 1 and 10/);
    expect(runCommand(sim, 'pc1', 'ping -c x 10.0.0.20').output[0]).toMatch(/invalid argument/);
    expect(runCommand(sim, 'pc1', 'ping -t 10.0.0.20').output[0]).toMatch(/invalid option/);
  });

  it('shows and flushes the ARP cache', () => {
    const sim = lan();
    expect(runCommand(sim, 'pc1', 'arp -n').output).toEqual([]);
    runCommand(sim, 'pc1', 'ping -c 1 10.0.0.20');
    const mac = sim.host('pc2').mac;

    expect(runCommand(sim, 'pc1', 'ip neigh').output).toEqual([
      `10.0.0.20 dev eth0 lladdr ${mac} REACHABLE`,
    ]);
    expect(runCommand(sim, 'pc1', 'arp -n').output[1]).toContain(mac);
    expect(runCommand(sim, 'pc1', 'arp -a').output).toEqual([
      `? (10.0.0.20) at ${mac} [ether] on eth0`,
    ]);

    sim.runFor(45_000);
    expect(runCommand(sim, 'pc1', 'ip neigh').output[0]).toMatch(/STALE$/);

    expect(runCommand(sim, 'pc1', 'ip neigh flush all').ok).toBe(true);
    expect(runCommand(sim, 'pc1', 'ip neigh show').output).toEqual([]);
  });

  it('prints the hostname', () => {
    expect(runCommand(lan(), 'pc2', 'hostname').output).toEqual(['pc2']);
  });
});

describe('switch commands (IOS style)', () => {
  it('shows the MAC address table, accepting abbreviations', () => {
    const sim = lan();
    runCommand(sim, 'pc1', 'ping -c 1 10.0.0.20');
    const out = runCommand(sim, 'sw1', 'sh mac add').output;
    expect(out).toContain(`   1    ${formatMacCisco(sim.host('pc1').mac)}    DYNAMIC     Fa0/1`);
    expect(out).toContain(`   1    ${formatMacCisco(sim.host('pc2').mac)}    DYNAMIC     Fa0/2`);
    expect(out.at(-1)).toBe('Total Mac Addresses for this criterion: 2');
  });

  it('shows which ports are connected', () => {
    const out = runCommand(lan(), 'sw1', 'show interfaces status').output;
    expect(out[1]).toBe('Fa0/1     connected    1');
    expect(out[4]).toBe('Fa0/4     notconnect   1');
  });

  it('clears the MAC address table', () => {
    const sim = lan();
    runCommand(sim, 'pc1', 'ping -c 1 10.0.0.20');
    expect(runCommand(sim, 'sw1', 'clear mac address-table dynamic').ok).toBe(true);
    expect(runCommand(sim, 'sw1', 'show mac address-table').output.at(-1)).toBe(
      'Total Mac Addresses for this criterion: 0',
    );
  });
});
