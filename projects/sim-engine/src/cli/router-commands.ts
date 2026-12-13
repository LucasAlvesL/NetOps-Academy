import { Ipv4Cidr, formatIpv4, maskToPrefix, parseIpv4, prefixToMask } from '../addressing/ipv4';
import { formatMacCisco } from '../addressing/mac';
import { Router } from '../devices/router';
import { SimError } from '../errors';
import { Simulation } from '../simulation';
import { IOS_INVALID, IosCommand, longInterfaceName, runIos, shutdownCommands } from './ios';
import { CliResult, fail, ok } from './result';
import {
  SERVICE_COMMANDS,
  globalServiceLines,
  interfaceServiceLines,
} from './router-service-commands';

const COMMANDS: readonly IosCommand<Router>[] = [
  {
    pattern: ['show', 'ip', 'interface', 'brief'],
    modes: ['exec'],
    help: 'show ip interface brief            addresses and state of every interface',
    run: ({ device, sim }) => showIpInterfaceBrief(device, sim),
  },
  {
    pattern: ['show', 'ip', 'route'],
    modes: ['exec'],
    help: 'show ip route                      the routing table',
    run: ({ device }) => showIpRoute(device),
  },
  {
    pattern: ['show', 'arp'],
    modes: ['exec'],
    help: 'show arp                           IP-to-MAC mappings the router has learned',
    run: ({ device, sim }) => showArp(device, sim),
  },
  {
    pattern: ['show', 'running-config'],
    modes: ['exec'],
    help: 'show running-config                the current configuration',
    run: ({ device, sim }) => showRunningConfig(device, sim),
  },
  {
    pattern: ['ping', '<ip>'],
    modes: ['exec'],
    help: 'ping <ip>                          send 5 ICMP echo requests',
    run: ({ device, sim, args }) => ping(device, sim, args[0] ?? ''),
  },
  {
    pattern: ['ip', 'address', '<ip>', '<mask>'],
    modes: ['config-if'],
    help: 'ip address <ip> <mask>             set this interface address',
    run: ({ device, state, args }) =>
      guard(() => {
        if (!state.iface) return fail([IOS_INVALID]);
        device.setAddress(state.iface, cidrFrom(args[0], args[1]));
        return ok();
      }),
  },
  {
    pattern: ['no', 'ip', 'address'],
    modes: ['config-if'],
    help: 'no ip address                      remove this interface address',
    run: ({ device, state }) => {
      if (!state.iface) return fail([IOS_INVALID]);
      device.setAddress(state.iface, null);
      return ok();
    },
  },
  {
    pattern: ['ip', 'route', '<network>', '<mask>', '<next-hop>'],
    modes: ['config'],
    help: 'ip route <network> <mask> <next-hop>   add a static route',
    run: ({ device, args }) =>
      guard(() => {
        device.addStaticRoute({ network: cidrFrom(args[0], args[1]), nextHop: ip(args[2]) });
        return ok();
      }),
  },
  {
    pattern: ['no', 'ip', 'route', '<network>', '<mask>', '<next-hop>'],
    modes: ['config'],
    help: 'no ip route <network> <mask> <next-hop>   remove a static route',
    run: ({ device, args }) =>
      guard(() =>
        device.removeStaticRoute({ network: cidrFrom(args[0], args[1]), nextHop: ip(args[2]) })
          ? ok()
          : fail(['%No matching route to delete']),
      ),
  },
  ...shutdownCommands<Router>(),
  ...SERVICE_COMMANDS,
];

/** Cisco IOS-style router commands, with the same modes and abbreviations as on a real router. */
export function runRouterCommand(
  router: Router,
  sim: Simulation,
  tokens: readonly string[],
): CliResult {
  return runIos(router, sim, tokens, COMMANDS);
}

function showIpInterfaceBrief(router: Router, sim: Simulation): CliResult {
  return ok([
    'Interface              IP-Address      OK? Method Status                Protocol',
    ...router.interfaceList().map((iface) => {
      const status = sim.network.portStatus({ deviceId: router.id, port: iface.port });
      const state =
        status === 'disabled' ? 'administratively down' : status === 'connected' ? 'up' : 'down';
      const protocol = status === 'connected' ? 'up' : 'down';
      return [
        longInterfaceName(iface.port).padEnd(23),
        (iface.address ? formatIpv4(iface.address.address) : 'unassigned').padEnd(16),
        'YES ',
        (iface.address ? 'manual' : 'unset').padEnd(7),
        state.padEnd(22),
        protocol,
      ].join('');
    }),
  ]);
}

function showIpRoute(router: Router): CliResult {
  const table = router.routingTable();
  const defaultRoute = table.find((r) => r.source === 'static' && r.network.prefix === 0);
  const code = { connected: 'C', local: 'L', static: 'S' } as const;
  return ok([
    'Codes: L - local, C - connected, S - static, * - candidate default',
    '',
    defaultRoute?.nextHop != null
      ? `Gateway of last resort is ${formatIpv4(defaultRoute.nextHop)} to network 0.0.0.0`
      : 'Gateway of last resort is not set',
    '',
    ...[...table]
      .sort((a, b) => a.network.address - b.network.address || a.network.prefix - b.network.prefix)
      .map((r) => {
        const net = `${formatIpv4(r.network.address)}/${r.network.prefix}`;
        const marker = `${code[r.source]}${r.network.prefix === 0 ? '*' : ''}`.padEnd(6);
        return r.source === 'static'
          ? `${marker}${net} [1/0] via ${formatIpv4(r.nextHop ?? 0)}`
          : `${marker}${net} is directly connected, ${longInterfaceName(r.port ?? '')}`;
      }),
  ]);
}

function showArp(router: Router, sim: Simulation): CliResult {
  const own = router
    .interfaceList()
    .filter(
      (i) =>
        i.address && sim.network.portStatus({ deviceId: router.id, port: i.port }) === 'connected',
    )
    .map((i) => ({ ip: i.address?.address ?? 0, age: '-', mac: i.mac, port: i.port }));
  const learned = router.arpTable().map((e) => ({
    ip: e.ip,
    age: String(Math.floor((sim.now - e.updatedAt) / 60_000)),
    mac: e.mac,
    port: e.port,
  }));
  return ok([
    'Protocol  Address          Age (min)  Hardware Addr   Type   Interface',
    ...[...own, ...learned]
      .sort((a, b) => a.ip - b.ip)
      .map(
        (e) =>
          `Internet  ${formatIpv4(e.ip).padEnd(17)}${e.age.padStart(9)}  ${formatMacCisco(e.mac)}  ARPA   ${longInterfaceName(e.port)}`,
      ),
  ]);
}

function showRunningConfig(router: Router, sim: Simulation): CliResult {
  const lines = ['Building configuration...', '', '!', `hostname ${router.name}`, '!'];
  for (const iface of router.interfaceList()) {
    lines.push(`interface ${longInterfaceName(iface.port)}`);
    lines.push(
      iface.address
        ? ` ip address ${formatIpv4(iface.address.address)} ${formatIpv4(prefixToMask(iface.address.prefix))}`
        : ' no ip address',
    );
    lines.push(...interfaceServiceLines(router, iface.port));
    if (!sim.network.isPortEnabled({ deviceId: router.id, port: iface.port }))
      lines.push(' shutdown');
    lines.push('!');
  }
  for (const route of router.staticRoutes()) {
    lines.push(
      `ip route ${formatIpv4(route.network.address)} ${formatIpv4(prefixToMask(route.network.prefix))} ${formatIpv4(route.nextHop)}`,
    );
  }
  lines.push(...globalServiceLines(router));
  lines.push('!', 'end');
  return ok(lines);
}

function ping(router: Router, sim: Simulation, target: string): CliResult {
  const dst = ip(target);
  const session = router.ping(dst);
  const run = sim.runUntil(() => session.done, session.count * session.timeoutMs + 1_000);
  const marks = session.outcomes
    .map((o) => (o.kind === 'reply' ? '!' : o.kind === 'unreachable' ? 'U' : '.'))
    .join('');
  const replies = session.outcomes.flatMap((o) => (o.kind === 'reply' ? [o.rttMs] : []));
  const percent = Math.round((replies.length / session.count) * 100);
  const lines = [
    'Type escape sequence to abort.',
    `Sending ${session.count}, 100-byte ICMP Echos to ${formatIpv4(dst)}, timeout is ${session.timeoutMs / 1000} seconds:`,
    marks,
    replies.length > 0
      ? `Success rate is ${percent} percent (${replies.length}/${session.count}), round-trip min/avg/max = ${Math.min(...replies)}/${Math.round(replies.reduce((a, b) => a + b, 0) / replies.length)}/${Math.max(...replies)} ms`
      : `Success rate is 0 percent (0/${session.count})`,
  ];
  if (run.stoppedBy === 'event-limit') {
    lines.push(
      '(simulation paused: an unusually large number of frames is moving through the network)',
    );
  }
  return replies.length > 0 ? ok(lines) : fail(lines);
}

function ip(text: string | undefined): number {
  return parseIpv4(text ?? '');
}

function cidrFrom(address: string | undefined, mask: string | undefined): Ipv4Cidr {
  return { address: ip(address), prefix: maskToPrefix(ip(mask)) };
}

/** IOS reports configuration errors with a leading "%". */
function guard(action: () => CliResult): CliResult {
  try {
    return action();
  } catch (error) {
    if (error instanceof SimError) return fail([`% ${error.message.replace(/^% /, '')}`]);
    throw error;
  }
}

/** Every router command, for completion. */
export { COMMANDS as ROUTER_COMMANDS };
