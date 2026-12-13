import { formatIpv4, maskToPrefix, parseIpv4, prefixToMask } from '../addressing/ipv4';
import { formatMacCisco } from '../addressing/mac';
import { aclKind } from '../devices/acl';
import { StaticNat, formatEndpoint } from '../devices/nat';
import { AclDirection, Router } from '../devices/router';
import { SimError } from '../errors';
import { IOS_INVALID, IosCommand, longInterfaceName, resolveInterface } from './ios';
import { CliResult, fail, ok } from './result';

/**
 * Router commands for access lists, NAT and the DHCP server: configuration, `show` and `clear`.
 * `ip dhcp pool` enters dhcp-config mode, as on IOS.
 */
export const SERVICE_COMMANDS: readonly IosCommand<Router>[] = [
  // --- access lists ---
  {
    pattern: ['access-list', '<number>', '<...>'],
    modes: ['config'],
    help: 'access-list <1-199> permit|deny ...   add an access-list entry',
    run: ({ device, args }) =>
      guard(() => {
        const number = aclNumber(args[0]);
        const words = (args[1] ?? '').split(/\s+/);
        if (words[0]?.toLowerCase() === 'remark') return ok();
        const acl = device.accessList(number, true);
        try {
          acl?.add(words);
        } catch (error) {
          if (acl && acl.entries.length === 0) device.removeAccessList(number);
          throw error;
        }
        return ok();
      }),
  },
  {
    pattern: ['no', 'access-list', '<number>'],
    modes: ['config'],
    help: 'no access-list <1-199>             delete a whole access list',
    run: ({ device, args }) =>
      guard(() => {
        device.removeAccessList(aclNumber(args[0]));
        return ok();
      }),
  },
  {
    pattern: ['ip', 'access-group', '<number>', '<direction>'],
    modes: ['config-if'],
    help: 'ip access-group <1-199> in|out     filter this interface with an access list',
    run: ({ device, state, args }) =>
      guard(() => {
        if (!state.iface) return fail([IOS_INVALID]);
        device.setAccessGroup(state.iface, direction(args[1]), aclNumber(args[0]));
        return ok();
      }),
  },
  {
    pattern: ['no', 'ip', 'access-group', '<number>', '<direction>'],
    modes: ['config-if'],
    help: 'no ip access-group <1-199> in|out  remove the filter',
    run: ({ device, state, args }) =>
      guard(() => {
        if (!state.iface) return fail([IOS_INVALID]);
        device.setAccessGroup(state.iface, direction(args[1]), null);
        return ok();
      }),
  },
  {
    pattern: ['show', 'access-lists'],
    modes: ['exec'],
    help: 'show access-lists                  entries and match counters',
    run: ({ device }) => ok(showAccessLists(device)),
  },
  // --- NAT ---
  {
    pattern: ['ip', 'nat', '<role>'],
    modes: ['config-if'],
    help: 'ip nat inside|outside              mark this interface for NAT',
    run: ({ device, state, args }) =>
      guard(() => {
        if (!state.iface) return fail([IOS_INVALID]);
        device.nat.roles.set(state.iface, natRole(args[0]));
        return ok();
      }),
  },
  {
    pattern: ['no', 'ip', 'nat', '<role>'],
    modes: ['config-if'],
    help: 'no ip nat inside|outside           remove the NAT role',
    run: ({ device, state, args }) =>
      guard(() => {
        if (!state.iface) return fail([IOS_INVALID]);
        natRole(args[0]);
        device.nat.roles.delete(state.iface);
        return ok();
      }),
  },
  {
    pattern: ['ip', 'nat', 'inside', 'source', 'list', '<number>', 'interface', '<...>'],
    modes: ['config'],
    help: 'ip nat inside source list <n> interface <if> overload   PAT behind one address',
    run: ({ device, args }) =>
      guard(() => {
        const acl = aclNumber(args[0]);
        const words = (args[1] ?? '').split(/\s+/);
        if (words.at(-1)?.toLowerCase() !== 'overload') {
          throw new SimError('invalid-argument', '% This lab supports PAT only: add "overload"');
        }
        const port = resolveInterface(device.ports, words.slice(0, -1).join(''));
        device.nat.setDynamic({ acl, outsideInterface: port });
        return ok();
      }),
  },
  {
    pattern: ['no', 'ip', 'nat', 'inside', 'source', 'list', '<...>'],
    modes: ['config'],
    help: 'no ip nat inside source list ...   remove PAT',
    run: ({ device }) => {
      device.nat.setDynamic(null);
      return ok();
    },
  },
  {
    pattern: ['ip', 'nat', 'inside', 'source', 'static', '<...>'],
    modes: ['config'],
    help: 'ip nat inside source static [tcp|udp] <local> [port] <global> [port]   static NAT',
    run: ({ device, args }) =>
      guard(() => {
        device.nat.addStatic(staticRule(args[0]));
        return ok();
      }),
  },
  {
    pattern: ['no', 'ip', 'nat', 'inside', 'source', 'static', '<...>'],
    modes: ['config'],
    help: 'no ip nat inside source static ...   remove a static entry',
    run: ({ device, args }) =>
      guard(() =>
        device.nat.removeStatic(staticRule(args[0])) ? ok() : fail(['% Translation not found']),
      ),
  },
  {
    pattern: ['show', 'ip', 'nat', 'translations'],
    modes: ['exec'],
    help: 'show ip nat translations           the NAT table',
    run: ({ device }) => ok(showNat(device)),
  },
  {
    pattern: ['clear', 'ip', 'nat', 'translation', '*'],
    modes: ['exec'],
    help: 'clear ip nat translation *         drop dynamic translations',
    run: ({ device }) => {
      device.nat.clearDynamic();
      return ok();
    },
  },
  // --- DHCP server ---
  {
    pattern: ['ip', 'dhcp', 'pool', '<name>'],
    modes: ['config'],
    help: 'ip dhcp pool <name>                create or edit a DHCP pool',
    run: ({ device, state, args }) => {
      const name = args[0] ?? '';
      device.dhcp.pool(name);
      state.mode = 'dhcp-config';
      state.pool = name;
      return ok();
    },
  },
  {
    pattern: ['no', 'ip', 'dhcp', 'pool', '<name>'],
    modes: ['config'],
    help: 'no ip dhcp pool <name>             delete a DHCP pool',
    run: ({ device, args }) =>
      device.dhcp.removePool(args[0] ?? '') ? ok() : fail(['% Pool does not exist']),
  },
  {
    pattern: ['ip', 'dhcp', 'excluded-address', '<ip>'],
    modes: ['config'],
    help: 'ip dhcp excluded-address <ip> [<ip>]   never hand out these addresses',
    run: ({ device, args }) =>
      guard(() => {
        device.dhcp.exclude(ip(args[0]));
        return ok();
      }),
  },
  {
    pattern: ['ip', 'dhcp', 'excluded-address', '<ip>', '<ip>'],
    modes: ['config'],
    run: ({ device, args }) =>
      guard(() => {
        device.dhcp.exclude(ip(args[0]), ip(args[1]));
        return ok();
      }),
  },
  {
    pattern: ['network', '<ip>', '<mask>'],
    modes: ['dhcp-config'],
    help: 'network <ip> <mask>                the subnet this pool serves',
    run: (ctx) =>
      poolEdit(ctx, (pool) => {
        const prefix = maskToPrefix(ip(ctx.args[1]));
        pool.network = { address: ip(ctx.args[0]), prefix };
      }),
  },
  {
    pattern: ['default-router', '<ip>'],
    modes: ['dhcp-config'],
    help: 'default-router <ip>                gateway given to clients',
    run: (ctx) =>
      poolEdit(ctx, (pool) => {
        pool.router = ip(ctx.args[0]);
      }),
  },
  {
    pattern: ['dns-server', '<ip>'],
    modes: ['dhcp-config'],
    help: 'dns-server <ip>                    DNS server given to clients',
    run: (ctx) =>
      poolEdit(ctx, (pool) => {
        pool.dns = ip(ctx.args[0]);
      }),
  },
  {
    pattern: ['lease', '<days>'],
    modes: ['dhcp-config'],
    help: 'lease <days>                       lease length (1-365 days)',
    run: (ctx) =>
      poolEdit(ctx, (pool) => {
        const days = Number(ctx.args[0]);
        if (!Number.isInteger(days) || days < 1 || days > 365) {
          throw new SimError('invalid-argument', '% Lease must be 1-365 days');
        }
        pool.leaseSeconds = days * 86_400;
      }),
  },
  {
    pattern: ['show', 'ip', 'dhcp', 'binding'],
    modes: ['exec'],
    help: 'show ip dhcp binding               addresses handed out',
    run: ({ device }) =>
      ok([
        'IP address       Hardware address    Pool',
        ...device.dhcp
          .bindingList()
          .map((b) => `${formatIpv4(b.ip).padEnd(17)}${formatMacCisco(b.mac).padEnd(20)}${b.pool}`),
      ]),
  },
  {
    pattern: ['show', 'ip', 'dhcp', 'pool'],
    modes: ['exec'],
    help: 'show ip dhcp pool                  configured pools',
    run: ({ device }) =>
      ok(
        device.dhcp
          .poolList()
          .flatMap((pool) => [
            `Pool ${pool.name} :`,
            ` Network               : ${pool.network ? `${formatIpv4(pool.network.address)}/${pool.network.prefix}` : 'not set'}`,
            ` Default router        : ${pool.router !== null ? formatIpv4(pool.router) : 'not set'}`,
            ` DNS server            : ${pool.dns !== null ? formatIpv4(pool.dns) : 'not set'}`,
            ` Leased addresses      : ${device.dhcp.bindingList().filter((b) => b.pool === pool.name).length}`,
          ]),
      ),
  },
  {
    pattern: ['clear', 'ip', 'dhcp', 'binding', '*'],
    modes: ['exec'],
    help: 'clear ip dhcp binding *            forget every lease',
    run: ({ device }) => {
      device.dhcp.clearBindings();
      return ok();
    },
  },
];

/** Lines inside an `interface` block of the running config. */
export function interfaceServiceLines(router: Router, port: string): string[] {
  const lines: string[] = [];
  for (const dir of ['in', 'out'] as const) {
    const group = router.accessGroup(port, dir);
    if (group !== null) lines.push(` ip access-group ${group} ${dir}`);
  }
  const role = router.nat.roles.get(port);
  if (role) lines.push(` ip nat ${role}`);
  return lines;
}

/** Global running-config lines for DHCP, NAT and access lists. */
export function globalServiceLines(router: Router): string[] {
  const lines: string[] = [];
  for (const range of router.dhcp.exclusions()) {
    lines.push(
      `ip dhcp excluded-address ${formatIpv4(range.start)}${range.end !== range.start ? ` ${formatIpv4(range.end)}` : ''}`,
    );
  }
  for (const pool of router.dhcp.poolList()) {
    lines.push(`ip dhcp pool ${pool.name}`);
    if (pool.network) {
      lines.push(
        ` network ${formatIpv4(pool.network.address)} ${formatIpv4(prefixToMask(pool.network.prefix))}`,
      );
    }
    if (pool.router !== null) lines.push(` default-router ${formatIpv4(pool.router)}`);
    if (pool.dns !== null) lines.push(` dns-server ${formatIpv4(pool.dns)}`);
    lines.push('!');
  }
  const rule = router.nat.rule;
  if (rule) {
    lines.push(
      `ip nat inside source list ${rule.acl} interface ${longInterfaceName(rule.outsideInterface)} overload`,
    );
  }
  for (const s of router.nat.staticRules()) {
    lines.push(`ip nat inside source static ${staticText(s)}`);
  }
  for (const acl of router.accessLists()) {
    for (const entry of acl.entries) {
      // `show access-lists` spells wildcards out; the config uses the plain form.
      lines.push(`access-list ${acl.number} ${entry.text.replace(', wildcard bits ', ' ')}`);
    }
  }
  return lines;
}

function showAccessLists(router: Router): string[] {
  return router
    .accessLists()
    .flatMap((acl) => [
      `${acl.kind === 'standard' ? 'Standard' : 'Extended'} IP access list ${acl.number}`,
      ...acl.entries.map(
        (e) =>
          `    ${e.sequence} ${e.text}${e.matches > 0 ? ` (${e.matches} match${e.matches === 1 ? '' : 'es'})` : ''}`,
      ),
    ]);
}

function showNat(router: Router): string[] {
  const col = (text: string): string => text.padEnd(22);
  return [
    `Pro  ${col('Inside global')}${col('Inside local')}${col('Outside local')}Outside global`,
    ...router.nat.translations().map((t) => {
      const outside = formatEndpoint(t.outside);
      return `${(t.protocol ?? '---').padEnd(5)}${col(formatEndpoint(t.insideGlobal))}${col(formatEndpoint(t.insideLocal))}${col(outside)}${outside}`;
    }),
  ];
}

function staticRule(text: string | undefined): StaticNat {
  const words = (text ?? '').toLowerCase().split(/\s+/);
  if (words.length === 2) {
    return {
      protocol: null,
      local: { ip: ip(words[0]), port: null },
      global: { ip: ip(words[1]), port: null },
    };
  }
  const [protocol, local, localPort, global, globalPort] = words;
  if (words.length !== 5 || (protocol !== 'tcp' && protocol !== 'udp')) {
    throw new SimError(
      'invalid-argument',
      '% Use: static <local> <global>, or static tcp|udp <local> <port> <global> <port>',
    );
  }
  return {
    protocol,
    local: { ip: ip(local), port: portNumber(localPort) },
    global: { ip: ip(global), port: portNumber(globalPort) },
  };
}

function staticText(s: StaticNat): string {
  const end = (e: StaticNat['local']): string =>
    `${formatIpv4(e.ip)}${e.port !== null ? ` ${e.port}` : ''}`;
  return `${s.protocol ? `${s.protocol} ` : ''}${end(s.local)} ${end(s.global)}`;
}

function poolEdit(
  ctx: Parameters<IosCommand<Router>['run']>[0],
  edit: (pool: ReturnType<Router['dhcp']['pool']>) => void,
): CliResult {
  return guard(() => {
    if (!ctx.state.pool) return fail([IOS_INVALID]);
    edit(ctx.device.dhcp.pool(ctx.state.pool));
    return ok();
  });
}

function aclNumber(text: string | undefined): number {
  const number = Number(text);
  if (!Number.isInteger(number) || number < 1 || number > 199) {
    throw new SimError('invalid-argument', '% Access list number must be 1-99 or 100-199');
  }
  aclKind(number);
  return number;
}

function direction(text: string | undefined): AclDirection {
  const value = text?.toLowerCase();
  if (value !== 'in' && value !== 'out') throw new SimError('invalid-argument', IOS_INVALID);
  return value;
}

function natRole(text: string | undefined): 'inside' | 'outside' {
  const value = text?.toLowerCase();
  if (value !== 'inside' && value !== 'outside') {
    throw new SimError('invalid-argument', IOS_INVALID);
  }
  return value;
}

function portNumber(text: string | undefined): number {
  const port = Number(text);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new SimError('invalid-argument', `% Invalid port ${text ?? ''}`);
  }
  return port;
}

function ip(text: string | undefined): number {
  return parseIpv4(text ?? '');
}

function guard(action: () => CliResult): CliResult {
  try {
    return action();
  } catch (error) {
    if (error instanceof SimError) return fail([`% ${error.message.replace(/^% /, '')}`]);
    throw error;
  }
}
