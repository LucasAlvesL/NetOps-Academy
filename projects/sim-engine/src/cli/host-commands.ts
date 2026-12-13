import {
  Ipv4Cidr,
  broadcastAddress,
  formatCidr,
  formatIpv4,
  isIpv4,
  networkAddress,
  parseCidr,
  parseIpv4,
} from '../addressing/ipv4';
import { parseMac } from '../addressing/mac';
import { idsSensor } from '../defense/ids';
import { HOST_PORT, Host } from '../devices/host';
import { SimError } from '../errors';
import { Simulation } from '../simulation';
import {
  NET_HELP,
  curlCommand,
  dhclientCommand,
  ncCommand,
  nslookupCommand,
  resolvectlCommand,
  sleepCommand,
  ssCommand,
  systemctlCommand,
  tracerouteCommand,
} from './host-net-commands';
import {
  IDS_HELP,
  SECURITY_HELP,
  flowsCommand,
  idsCommand,
  tcpdumpCommand,
} from './host-security-commands';
import { CliResult, fail, ok } from './result';

export const MAX_PING_COUNT = 10;
/** Neighbours confirmed within this window show as REACHABLE, older ones as STALE. */
const REACHABLE_MS = 30_000;

const HELP = [
  'Available commands:',
  '  ip addr                              show interface addresses',
  '  ip addr add <ip>/<prefix> dev eth0   assign an address',
  '  ip addr del <ip>/<prefix> dev eth0   remove an address',
  '  ip route                             show the routing table',
  '  ip route add default via <ip>        set the default gateway',
  '  ip route del default                 remove the default gateway',
  '  ip neigh                             show the ARP cache',
  '  ip neigh flush all                   clear the ARP cache',
  '  ip neigh add <ip> lladdr <mac> dev eth0   add a permanent ARP entry',
  '  ip neigh del <ip> dev eth0           remove a permanent ARP entry',
  '  arp -n                               show the ARP cache (classic format)',
  `  ping [-c <1-${MAX_PING_COUNT}>] <ip>                 send ICMP echo requests (default 4)`,
  ...NET_HELP,
  ...SECURITY_HELP,
  "  hostname                             show this host's name",
];

const IP_USAGE = ['Usage: ip { addr | route | neigh } [ show | add | del | flush ] ...'];

type IpObject = 'addr' | 'route' | 'neigh';
const IP_OBJECTS: Readonly<Record<string, IpObject>> = {
  a: 'addr',
  addr: 'addr',
  address: 'addr',
  r: 'route',
  ro: 'route',
  route: 'route',
  n: 'neigh',
  neigh: 'neigh',
  neighbor: 'neigh',
  neighbour: 'neigh',
};

export function runHostCommand(sim: Simulation, host: Host, tokens: readonly string[]): CliResult {
  const [command, ...args] = tokens;
  switch (command) {
    case 'help':
      return ok(idsSensor(sim, host.id) ? [...HELP, ...IDS_HELP] : HELP);
    case 'hostname':
      return ok([host.name]);
    case 'ip':
      return ipCommand(sim, host, args);
    case 'arp':
      return arpCommand(host, args);
    case 'ping':
      return pingCommand(sim, host, args);
    case 'nc':
    case 'netcat':
      return ncCommand(sim, host, args);
    case 'curl':
      return curlCommand(sim, host, args);
    case 'dhclient':
      return dhclientCommand(sim, host, args);
    case 'nslookup':
      return nslookupCommand(sim, host, args);
    case 'traceroute':
      return tracerouteCommand(sim, host, args);
    case 'ss':
      return ssCommand(host, args);
    case 'sleep':
      return sleepCommand(sim, args);
    case 'systemctl':
      return systemctlCommand(host, args);
    case 'resolvectl':
      return resolvectlCommand(host, args);
    case 'tcpdump':
      return tcpdumpCommand(sim, host, args);
    case 'flows':
      return flowsCommand(sim, host, args);
    case 'ids':
      return idsCommand(sim, host, args);
    default:
      return fail([`${command}: command not found. Type "help" to list commands.`]);
  }
}

function ipCommand(sim: Simulation, host: Host, args: readonly string[]): CliResult {
  const [objectWord, action = 'show', ...rest] = args;
  const object = objectWord === undefined ? undefined : IP_OBJECTS[objectWord];
  if (!object) return fail(IP_USAGE);
  switch (object) {
    case 'addr':
      return ipAddr(sim, host, action, rest);
    case 'route':
      return ipRoute(host, action, rest);
    case 'neigh':
      return ipNeigh(sim, host, action, rest);
  }
}

function ipAddr(sim: Simulation, host: Host, action: string, rest: readonly string[]): CliResult {
  if (action === 'show' || action === 'list') {
    const up = sim.network.portStatus({ deviceId: host.id, port: HOST_PORT }) === 'connected';
    const address = host.address;
    return ok([
      `1: ${HOST_PORT}: <${up ? 'BROADCAST,UP,LOWER_UP' : 'NO-CARRIER,BROADCAST,UP'}> mtu 1500 state ${up ? 'UP' : 'DOWN'}`,
      `    link/ether ${host.mac} brd ff:ff:ff:ff:ff:ff`,
      ...(address
        ? [
            `    inet ${formatCidr(address)} brd ${formatIpv4(broadcastAddress(address.address, address.prefix))} scope global ${HOST_PORT}`,
          ]
        : []),
    ]);
  }
  if (action === 'add') {
    const cidr = addressArgument(rest);
    const current = host.address;
    if (current) {
      return fail([
        'RTNETLINK answers: File exists',
        `${HOST_PORT} already has ${formatCidr(current)}. Remove it first: ip addr del ${formatCidr(current)} dev ${HOST_PORT}`,
      ]);
    }
    host.setAddress(cidr);
    return ok();
  }
  if (action === 'del' || action === 'delete') {
    const cidr = addressArgument(rest);
    const current = host.address;
    if (!current || current.address !== cidr.address || current.prefix !== cidr.prefix) {
      return fail(['RTNETLINK answers: Cannot assign requested address']);
    }
    host.setAddress(null);
    return ok();
  }
  return fail(IP_USAGE);
}

function addressArgument(rest: readonly string[]): Ipv4Cidr {
  const [cidrText, devKeyword, devName] = rest;
  if (cidrText === undefined) {
    throw new SimError('invalid-argument', 'an address is required, e.g. 10.0.0.10/24');
  }
  if (devKeyword !== 'dev' || devName === undefined) {
    throw new SimError('invalid-argument', 'Not enough information: "dev" argument is required.');
  }
  if (devName !== HOST_PORT) {
    throw new SimError('invalid-argument', `Cannot find device "${devName}"`);
  }
  return parseCidr(cidrText);
}

function ipRoute(host: Host, action: string, rest: readonly string[]): CliResult {
  if (action === 'show' || action === 'list') {
    const lines: string[] = [];
    if (host.gateway !== null)
      lines.push(`default via ${formatIpv4(host.gateway)} dev ${HOST_PORT}`);
    const address = host.address;
    if (address) {
      const net = formatIpv4(networkAddress(address.address, address.prefix));
      lines.push(
        `${net}/${address.prefix} dev ${HOST_PORT} proto kernel scope link src ${formatIpv4(address.address)}`,
      );
    }
    return ok(lines);
  }
  const [destination, viaKeyword, gatewayText] = rest;
  if (destination !== 'default' && destination !== '0.0.0.0/0') {
    return fail([
      'Only the default route can be changed on this host: ip route add default via <ip>',
    ]);
  }
  if (action === 'add') {
    if (viaKeyword !== 'via' || gatewayText === undefined) {
      return fail(['Usage: ip route add default via <ip>']);
    }
    if (host.gateway !== null) return fail(['RTNETLINK answers: File exists']);
    host.setGateway(parseIpv4(gatewayText));
    return ok();
  }
  if (action === 'del' || action === 'delete') {
    if (host.gateway === null) return fail(['RTNETLINK answers: No such process']);
    host.setGateway(null);
    return ok();
  }
  return fail(IP_USAGE);
}

function ipNeigh(sim: Simulation, host: Host, action: string, rest: readonly string[]): CliResult {
  if (action === 'show' || action === 'list') {
    const lines = [
      ...host.arpTable().map((entry) => ({
        ip: entry.ip,
        text: `${formatIpv4(entry.ip)} dev ${HOST_PORT} lladdr ${entry.mac} ${host.isStaticArp(entry.ip) ? 'PERMANENT' : sim.now - entry.updatedAt <= REACHABLE_MS ? 'REACHABLE' : 'STALE'}`,
      })),
      ...host
        .pendingResolutions()
        .map((ip) => ({ ip, text: `${formatIpv4(ip)} dev ${HOST_PORT}  INCOMPLETE` })),
    ].sort((a, b) => a.ip - b.ip);
    return ok(lines.map((l) => l.text));
  }
  if (action === 'add' || action === 'replace') {
    // ip neigh add <ip> lladdr <mac> dev eth0 [nud permanent]
    const [ipText, lladdr, macText, dev, devName, nud, state] = rest;
    if (
      ipText === undefined ||
      lladdr !== 'lladdr' ||
      macText === undefined ||
      dev !== 'dev' ||
      devName !== HOST_PORT ||
      (nud !== undefined && (nud !== 'nud' || state !== 'permanent'))
    ) {
      return fail(['Usage: ip neigh add <ip> lladdr <mac> dev eth0 [nud permanent]']);
    }
    const ip = parseIpv4(ipText);
    if (action === 'add' && host.isStaticArp(ip)) return fail(['RTNETLINK answers: File exists']);
    host.addStaticArp(ip, parseMac(macText));
    return ok();
  }
  if (action === 'del' || action === 'delete') {
    const [ipText, dev, devName] = rest;
    if (ipText === undefined || dev !== 'dev' || devName !== HOST_PORT) {
      return fail(['Usage: ip neigh del <ip> dev eth0']);
    }
    return host.removeStaticArp(parseIpv4(ipText))
      ? ok()
      : fail(['RTNETLINK answers: No such file or directory']);
  }
  if (action === 'flush') {
    const target = rest.join(' ');
    if (target !== 'all' && target !== `dev ${HOST_PORT}`)
      return fail(['Usage: ip neigh flush all']);
    host.flushArp();
    return ok();
  }
  return fail(IP_USAGE);
}

function arpCommand(host: Host, args: readonly string[]): CliResult {
  const flags = args.join(' ');
  if (flags !== '' && flags !== '-n' && flags !== '-a') {
    return fail(['Usage: arp -n']);
  }
  const entries = host.arpTable();
  if (flags === '-a') {
    return ok(entries.map((e) => `? (${formatIpv4(e.ip)}) at ${e.mac} [ether] on ${HOST_PORT}`));
  }
  if (entries.length === 0) return ok();
  return ok([
    'Address                  HWtype  HWaddress           Flags Mask            Iface',
    ...entries.map(
      (e) => `${formatIpv4(e.ip).padEnd(25)}ether   ${e.mac}   C                     ${HOST_PORT}`,
    ),
  ]);
}

function pingCommand(sim: Simulation, host: Host, args: readonly string[]): CliResult {
  let count = 4;
  let targetText: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] as string;
    if (arg === '-c') {
      const value = args[++i];
      if (value === undefined || !/^\d+$/.test(value)) {
        return fail([`ping: invalid argument: '${value ?? ''}'`]);
      }
      count = Number(value);
      if (count < 1 || count > MAX_PING_COUNT) {
        return fail([`ping: count must be between 1 and ${MAX_PING_COUNT} in this lab`]);
      }
    } else if (arg.startsWith('-')) {
      return fail([`ping: invalid option -- '${arg.slice(1)}'`]);
    } else if (targetText === undefined) {
      targetText = arg;
    } else {
      return fail(['ping: only one destination is allowed']);
    }
  }
  if (targetText === undefined) return fail(['ping: usage error: Destination address required']);
  if (!isIpv4(targetText)) return fail([`ping: ${targetText}: Name or service not known`]);

  const target = formatIpv4(parseIpv4(targetText));
  const session = host.ping(parseIpv4(targetText), { count });
  const run = sim.runUntil(
    () => session.done,
    count * session.intervalMs + session.timeoutMs + 1_000,
  );
  if (session.error) return fail([`ping: connect: ${session.error}`]);

  const source = host.address ? formatIpv4(host.address.address) : '0.0.0.0';
  const lines = [`PING ${target} (${target}) 56(84) bytes of data.`];
  let received = 0;
  let errors = 0;
  for (const outcome of [...session.outcomes].sort((a, b) => a.seq - b.seq)) {
    if (outcome.kind === 'reply') {
      received++;
      lines.push(
        `64 bytes from ${target}: icmp_seq=${outcome.seq} ttl=${outcome.ttl} time=${outcome.rttMs.toFixed(1)} ms`,
      );
    } else if (outcome.kind === 'unreachable') {
      errors++;
      lines.push(`From ${source} icmp_seq=${outcome.seq} Destination Host Unreachable`);
    }
  }
  if (run.stoppedBy === 'event-limit') {
    lines.push(
      '(simulation paused: an unusually large number of frames is moving through the network)',
    );
  }
  const loss = Math.round(((count - received) / count) * 100);
  lines.push(
    '',
    `--- ${target} ping statistics ---`,
    `${count} packets transmitted, ${received} received, ${errors > 0 ? `+${errors} errors, ` : ''}${loss}% packet loss`,
  );
  return { ok: received > 0, output: lines };
}
