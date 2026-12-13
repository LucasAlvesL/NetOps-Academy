import { Ipv4, formatCidr, formatIpv4, isIpv4, parseIpv4 } from '../addressing/ipv4';
import { HOST_PORT, Host, TracerouteHop } from '../devices/host';
import { httpRequest, parseHttpResponse } from '../devices/services';
import { TcpOutcome } from '../devices/tcp';
import { WELL_KNOWN_PORTS } from '../packets';
import { Simulation } from '../simulation';
import { CliResult, fail, ok } from './result';

/**
 * Host commands above layer 3: nc, curl, dhclient, nslookup, traceroute and ss. Each starts a
 * session on the host and advances simulated time until it finishes, like `ping`.
 */

export const NET_HELP = [
  '  nc [-z] [-w <s>] <host> <port>       open a TCP connection (-z: only test the port)',
  '  curl [-i] http://<host>[:port]/path  fetch a web page (-i: include headers)',
  '  dhclient [-r]                        get an address by DHCP (-r: release it)',
  '  nslookup <name>                      ask the DNS server for an address',
  '  traceroute <host>                    list the routers on the path',
  '  ss [-t|-u] [-l] [-a]                 list sockets (-l: listening only)',
  '  systemctl start|stop|restart|status <service>   control a server program',
  '  sleep <1-60>                         let simulated time pass (attacks, timers)',
  '  resolvectl dns eth0 <ip>             set the DNS server (resolvectl status: show it)',
];

const TCP_ERRORS: Readonly<Record<TcpOutcome, string>> = {
  open: 'Success',
  refused: 'Connection refused',
  timeout: 'Connection timed out',
  unreachable: 'No route to host',
  filtered: 'No route to host',
  'no-route': 'Network is unreachable',
};

/** Resolves a name or dotted address; on failure returns the error text. */
function resolveTarget(
  sim: Simulation,
  host: Host,
  text: string,
): { ip: Ipv4 } | { error: string } {
  if (isIpv4(text)) return { ip: parseIpv4(text) };
  if (!/^[a-z0-9.-]+$/i.test(text)) return { error: 'Name or service not known' };
  const lookup = host.resolve(text);
  sim.runUntil(() => lookup.done, 3_000);
  const address = lookup.addresses[0];
  return lookup.outcome === 'resolved' && address !== undefined
    ? { ip: address }
    : { error: 'Temporary failure in name resolution' };
}

function lines(text: string): string[] {
  return text.replace(/(\r?\n)+$/, '').split(/\r?\n/);
}

export function ncCommand(sim: Simulation, host: Host, args: readonly string[]): CliResult {
  let scan = false;
  let timeoutMs = 5_000;
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] as string;
    if (arg === '-z' || arg === '-zv' || arg === '-vz') scan = true;
    else if (arg === '-v') continue;
    else if (arg === '-w') {
      const value = args[++i];
      if (value === undefined || !/^\d+$/.test(value) || +value < 1 || +value > 30) {
        return fail(['nc: timeout must be 1-30 seconds']);
      }
      timeoutMs = Number(value) * 1_000;
    } else if (arg.startsWith('-')) return fail([`nc: invalid option -- '${arg.slice(1)}'`]);
    else rest.push(arg);
  }
  const [target, portText] = rest;
  if (target === undefined || portText === undefined || rest.length > 2) {
    return fail(['usage: nc [-z] [-w timeout] destination port']);
  }
  if (!/^\d+$/.test(portText) || +portText < 1 || +portText > 65_535) {
    return fail([`nc: port number invalid: ${portText}`]);
  }
  const port = Number(portText);
  const resolved = resolveTarget(sim, host, target);
  if ('error' in resolved) return fail([`nc: getaddrinfo for host "${target}": ${resolved.error}`]);

  const session = host.connect(resolved.ip, port, { read: !scan, timeoutMs });
  sim.runUntil(() => session.done, timeoutMs + 3_000);
  if (session.outcome !== 'open') {
    return fail([
      `nc: connect to ${formatIpv4(resolved.ip)} port ${port} (tcp) failed: ${TCP_ERRORS[session.outcome ?? 'timeout']}`,
    ]);
  }
  const service = WELL_KNOWN_PORTS[port] ?? '*';
  const output = [`Connection to ${target} ${port} port [tcp/${service}] succeeded!`];
  if (!scan && session.response) output.push(...lines(session.response));
  return ok(output);
}

export function curlCommand(sim: Simulation, host: Host, args: readonly string[]): CliResult {
  let headers = false;
  let url: string | undefined;
  for (const arg of args) {
    if (arg === '-i' || arg === '-I' || arg === '-v') headers = true;
    else if (arg === '-s') continue;
    else if (arg.startsWith('-')) return fail([`curl: option ${arg}: is unknown`]);
    else if (url === undefined) url = arg;
    else return fail(['curl: only one URL is supported in this lab']);
  }
  if (url === undefined) return fail(["curl: try 'curl http://<host>/'"]);
  const match = /^(?:([a-z]+):\/\/)?([^/:]+)(?::(\d+))?(\/.*)?$/i.exec(url);
  if (!match) return fail(['curl: (3) URL using bad/illegal format or missing URL']);
  const [, scheme = 'http', name = '', portText, path = '/'] = match;
  if (scheme.toLowerCase() !== 'http') {
    return fail([`curl: (1) Protocol "${scheme}" not supported (this lab simulates plain HTTP)`]);
  }
  const port = portText === undefined ? 80 : Number(portText);
  if (port < 1 || port > 65_535) {
    return fail(['curl: (3) URL using bad/illegal format or missing URL']);
  }
  const resolved = resolveTarget(sim, host, name);
  if ('error' in resolved) return fail([`curl: (6) Could not resolve host: ${name}`]);

  const session = host.connect(resolved.ip, port, { request: httpRequest(name, path) });
  sim.runUntil(() => session.done, 9_000);
  if (session.outcome !== 'open') {
    const code = session.outcome === 'timeout' ? 28 : 7;
    return fail([
      `curl: (${code}) Failed to connect to ${name} port ${port}: ${TCP_ERRORS[session.outcome ?? 'timeout']}`,
    ]);
  }
  const response = parseHttpResponse(session.response);
  if (!response) return fail(['curl: (52) Empty reply from server']);
  return {
    ok: /^HTTP\/1\.[01] [23]/.test(response.status),
    output: lines(headers ? session.response : response.body),
  };
}

export function dhclientCommand(sim: Simulation, host: Host, args: readonly string[]): CliResult {
  const flags = args.filter((a) => a !== HOST_PORT && a !== '-v');
  if (flags.length === 1 && flags[0] === '-r') {
    const lease = host.lease;
    if (!lease || !host.releaseDhcp()) return fail(['dhclient: no lease to release']);
    // Let the release reach the server, not just leave the host.
    sim.runUntil(() => false, 1_000);
    return ok([
      `DHCPRELEASE of ${formatIpv4(lease.address.address)} on ${HOST_PORT} to ${formatIpv4(lease.server)} port 67`,
    ]);
  }
  if (flags.length > 0) return fail(['usage: dhclient [-r] [eth0]']);
  if (host.address !== null && host.lease === null) {
    return fail([
      `dhclient: ${HOST_PORT} has a static address (${formatCidr(host.address)}). Remove it first with ip addr del.`,
    ]);
  }
  const session = host.requestDhcp();
  sim.runUntil(() => session.done, 15_000);
  const output = [`DHCPDISCOVER on ${HOST_PORT} to 255.255.255.255 port 67`];
  if (session.outcome === 'bound' && session.lease) {
    const { lease } = session;
    const address = formatIpv4(lease.address.address);
    const server = formatIpv4(lease.server);
    output.push(
      `DHCPOFFER of ${address} from ${server}`,
      `DHCPREQUEST for ${address} on ${HOST_PORT} to 255.255.255.255 port 67`,
      `DHCPACK of ${address} from ${server}`,
      `bound to ${formatCidr(lease.address)} -- renewal in ${Math.floor(lease.leaseSeconds / 2)} seconds.`,
    );
    if (lease.router !== null) output.push(`gateway ${formatIpv4(lease.router)}`);
    if (lease.dns !== null) output.push(`nameserver ${formatIpv4(lease.dns)}`);
    return ok(output);
  }
  if (session.outcome === 'nak') {
    return fail([...output, 'DHCPNAK received: the server refused the request']);
  }
  return fail([...output, 'No DHCPOFFERS received.']);
}

export function nslookupCommand(sim: Simulation, host: Host, args: readonly string[]): CliResult {
  const [name] = args;
  if (name === undefined || args.length > 1) return fail(['usage: nslookup <name>']);
  const lookup = host.resolve(name);
  sim.runUntil(() => lookup.done, 3_000);
  if (lookup.outcome === 'no-server') {
    return fail([';; no nameserver configured (get one with dhclient)']);
  }
  const server = formatIpv4(lookup.server ?? 0);
  const head = [`Server:\t\t${server}`, `Address:\t${server}#53`, ''];
  if (lookup.outcome === 'resolved') {
    return ok([
      ...head,
      `Name:\t${lookup.name}`,
      ...lookup.addresses.map((a) => `Address: ${formatIpv4(a)}`),
    ]);
  }
  if (lookup.outcome === 'nxdomain') {
    return fail([...head, `** server can't find ${lookup.name}: NXDOMAIN`]);
  }
  return fail([';; connection timed out; no servers could be reached']);
}

const HOP_MARKS: Partial<Record<TracerouteHop['kind'], string>> = {
  'host-unreachable': ' !H',
  'net-unreachable': ' !N',
  filtered: ' !X',
};

export function tracerouteCommand(sim: Simulation, host: Host, args: readonly string[]): CliResult {
  const [target] = args;
  if (target === undefined || args.length > 1) return fail(['usage: traceroute <host>']);
  const resolved = resolveTarget(sim, host, target);
  if ('error' in resolved) return fail([`${target}: ${resolved.error}`]);
  const maxHops = 15;
  const session = host.traceroute(resolved.ip, maxHops);
  sim.runUntil(() => session.done, maxHops * 2_000 + 2_000);
  if (session.error) return fail([`traceroute: ${session.error}`]);
  const output = [
    `traceroute to ${target} (${formatIpv4(resolved.ip)}), ${maxHops} hops max, 60 byte packets`,
  ];
  for (const hop of session.hops) {
    const index = String(hop.ttl).padStart(2);
    output.push(
      hop.from === null
        ? `${index}  * * *`
        : `${index}  ${formatIpv4(hop.from)}  ${(hop.rttMs ?? 0).toFixed(3)} ms${HOP_MARKS[hop.kind] ?? ''}`,
    );
  }
  return { ok: session.hops.at(-1)?.kind === 'destination', output };
}

export function ssCommand(host: Host, args: readonly string[]): CliResult {
  const letters = args.join('').replace(/-/g, '');
  if (args.some((a) => !a.startsWith('-')) || /[^tulna]/.test(letters)) {
    return fail(['usage: ss [-t] [-u] [-l] [-a]']);
  }
  const wantUdp = letters.includes('u');
  const wantTcp = !wantUdp || letters.includes('t');
  const listeningOnly = letters.includes('l');
  const local = host.address ? formatIpv4(host.address.address) : '0.0.0.0';
  const rows: string[] = [];
  if (listeningOnly || letters.includes('a')) {
    for (const s of host.listening()) {
      if (s.protocol === 'tcp' ? !wantTcp : !wantUdp) continue;
      rows.push(
        row(
          s.protocol,
          s.protocol === 'tcp' ? 'LISTEN' : 'UNCONN',
          `0.0.0.0:${s.port}`,
          '0.0.0.0:*',
        ),
      );
    }
  }
  if (!listeningOnly && wantTcp) {
    for (const s of host.tcpSockets()) {
      rows.push(
        row('tcp', s.state, `${local}:${s.localPort}`, `${formatIpv4(s.remote)}:${s.remotePort}`),
      );
    }
  }
  return ok([row('Netid', 'State', 'Local Address:Port', 'Peer Address:Port'), ...rows]);
}

function row(netid: string, state: string, local: string, peer: string): string {
  return `${netid.padEnd(6)}${state.padEnd(11)}${local.padEnd(22)}${peer}`;
}

/** Common names students type for the simulated services. */
const SERVICE_ALIASES: Readonly<Record<string, string>> = {
  nginx: 'http',
  apache2: 'http',
  httpd: 'http',
  web: 'http',
  sshd: 'ssh',
  dns: 'domain',
  named: 'domain',
  bind9: 'domain',
  dhcpd: 'bootps',
  'isc-dhcp-server': 'bootps',
};

export function systemctlCommand(host: Host, args: readonly string[]): CliResult {
  const [action, rawName] = args;
  if (action === 'list-units' || (action === undefined && rawName === undefined)) {
    return ok(
      host
        .services()
        .map(
          (s) =>
            `${`${s.name}.service`.padEnd(20)}${s.running ? 'active (running)' : 'inactive (dead)  '}  ${s.protocol}/${s.port}`,
        ),
    );
  }
  if (rawName === undefined || args.length > 2) {
    return fail(['usage: systemctl start|stop|restart|status <service>']);
  }
  const name =
    SERVICE_ALIASES[rawName.replace(/\.service$/, '')] ?? rawName.replace(/\.service$/, '');
  const known = host.services().find((s) => s.name === name);
  if (!known) return fail([`Unit ${rawName}.service could not be found.`]);
  switch (action) {
    case 'start':
      if (known.running) return ok();
      return host.startService(name)
        ? ok()
        : fail([`Job for ${name}.service failed: port ${known.port} is already in use.`]);
    case 'stop':
      if (known.running) host.stopService(name);
      return ok();
    case 'restart':
      if (known.running) host.stopService(name);
      return host.startService(name)
        ? ok()
        : fail([`Job for ${name}.service failed: port ${known.port} is already in use.`]);
    case 'status':
      return {
        ok: known.running,
        output: [
          `● ${name}.service`,
          `     Active: ${known.running ? 'active (running)' : 'inactive (dead)'}`,
          `     Listen: ${known.protocol}/${known.port}`,
        ],
      };
    default:
      return fail([`Unknown command verb ${action ?? ''}.`]);
  }
}

export function resolvectlCommand(host: Host, args: readonly string[]): CliResult {
  const [action, dev, server] = args;
  if (action === undefined || action === 'status') {
    return ok([
      `Link 2 (${HOST_PORT})`,
      `    DNS Servers: ${host.dns === null ? '(none)' : formatIpv4(host.dns)}`,
    ]);
  }
  if (action !== 'dns' || dev === undefined) {
    return fail(['usage: resolvectl dns eth0 <ip>   |   resolvectl status']);
  }
  if (dev !== HOST_PORT) return fail([`Failed to resolve interface "${dev}": No such device`]);
  if (server === undefined) {
    return ok([`Link 2 (${HOST_PORT}): ${host.dns === null ? '' : formatIpv4(host.dns)}`]);
  }
  if (!isIpv4(server) || args.length > 3)
    return fail([`Failed to parse DNS server address: ${server}`]);
  host.setDns(parseIpv4(server));
  return ok();
}

export const MAX_SLEEP_SECONDS = 60;

/** Lets simulated time pass, so scheduled traffic (attacks, retries) can happen. */
export function sleepCommand(sim: Simulation, args: readonly string[]): CliResult {
  const [value] = args;
  const seconds = Number(value?.replace(/s$/, ''));
  if (args.length !== 1 || !Number.isFinite(seconds) || seconds <= 0) {
    return fail(['usage: sleep <seconds>']);
  }
  if (seconds > MAX_SLEEP_SECONDS) {
    return fail([`sleep: at most ${MAX_SLEEP_SECONDS} seconds in this lab`]);
  }
  const run = sim.runFor(seconds * 1_000);
  return ok(
    run.stoppedBy === 'event-limit'
      ? ['(simulation paused: an unusually large number of frames is moving through the network)']
      : [],
  );
}
