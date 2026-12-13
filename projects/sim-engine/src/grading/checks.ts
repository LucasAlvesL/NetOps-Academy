import { formatCidr, formatIpv4, inSubnet, parseCidr, parseIpv4 } from '../addressing/ipv4';
import { httpRequest, normalizeName, parseHttpResponse } from '../devices/services';
import { TcpOutcome } from '../devices/tcp';
import { idsSensor } from '../defense/ids';
import { Host } from '../devices/host';
import { Router } from '../devices/router';
import { formatMacCisco } from '../addressing/mac';
import { SimError } from '../errors';
import { CapturedFrame } from '../network';
import { Simulation } from '../simulation';

/**
 * Grading inspects the resulting network state — never the commands a student typed —
 * so any correct solution passes.
 *
 * Teaching rule: `observed` reports only what IS in the network, never the expected value
 * or the fix. Hints (Phase 3) decide how much of the answer to reveal, and when.
 */
export interface CheckOutcome {
  readonly passed: boolean;
  readonly observed: string;
}

export interface Check {
  readonly id: string;
  /** What the student is asked to achieve. Lesson authors may override it to reveal less. */
  readonly description: string;
  evaluate(sim: Simulation): CheckOutcome;
}

export interface CheckResult extends CheckOutcome {
  readonly id: string;
  readonly description: string;
}

export interface GradeReport {
  /** Fraction of checks passed, 0..1. */
  readonly score: number;
  readonly passed: boolean;
  readonly results: readonly CheckResult[];
}

export interface CheckMeta {
  readonly id?: string;
  readonly description?: string;
}

export function grade(sim: Simulation, checks: readonly Check[]): GradeReport {
  if (checks.length === 0) throw new SimError('invalid-argument', 'A lab needs at least one check');
  const ids = new Set(checks.map((c) => c.id));
  if (ids.size !== checks.length)
    throw new SimError('invalid-argument', 'Check ids must be unique');

  const results = checks.map((check): CheckResult => {
    try {
      return { id: check.id, description: check.description, ...check.evaluate(sim) };
    } catch (error) {
      if (!(error instanceof SimError)) throw error;
      return {
        id: check.id,
        description: check.description,
        passed: false,
        observed: error.message,
      };
    }
  });
  const passedCount = results.filter((r) => r.passed).length;
  return { score: passedCount / results.length, passed: passedCount === results.length, results };
}

/** Host interface has exactly this address and prefix. */
export function hostHasAddress(hostId: string, cidr: string, meta: CheckMeta = {}): Check {
  const expected = parseCidr(cidr);
  return {
    id: meta.id ?? `address:${hostId}`,
    description: meta.description ?? `${hostId} is configured as ${formatCidr(expected)}`,
    evaluate: (sim) => {
      const actual = sim.host(hostId).address;
      return {
        passed: actual?.address === expected.address && actual.prefix === expected.prefix,
        observed: actual ? `${hostId} has ${formatCidr(actual)}` : `${hostId} has no IPv4 address`,
      };
    },
  };
}

export function hostHasGateway(hostId: string, gateway: string, meta: CheckMeta = {}): Check {
  const expected = parseIpv4(gateway);
  return {
    id: meta.id ?? `gateway:${hostId}`,
    description: meta.description ?? `${hostId} uses ${gateway} as its default gateway`,
    evaluate: (sim) => {
      const actual = sim.host(hostId).gateway;
      return {
        passed: actual === expected,
        observed:
          actual === null
            ? `${hostId} has no default gateway`
            : `${hostId} uses ${formatIpv4(actual)}`,
      };
    },
  };
}

/** Active probe: sends one ping and advances simulated time until it settles. */
export function hostCanReach(hostId: string, target: string, meta: CheckMeta = {}): Check {
  return reachability(hostId, target, true, meta);
}

/** Active probe that passes when traffic is blocked — for segmentation and firewall labs. */
export function hostCannotReach(hostId: string, target: string, meta: CheckMeta = {}): Check {
  return reachability(hostId, target, false, meta);
}

function reachability(
  hostId: string,
  target: string,
  shouldReach: boolean,
  meta: CheckMeta,
): Check {
  const targetIp = parseIpv4(target);
  return {
    id: meta.id ?? `${shouldReach ? 'reach' : 'blocked'}:${hostId}->${target}`,
    description: meta.description ?? `${hostId} ${shouldReach ? 'can' : 'cannot'} reach ${target}`,
    evaluate: (sim) => {
      const session = sim.host(hostId).ping(targetIp, { count: 1 });
      sim.runUntil(() => session.done, session.timeoutMs + 1_000);
      const outcome = session.outcomes[0];
      const reached = outcome?.kind === 'reply';
      let observed: string;
      if (session.error) observed = `${hostId} could not send to ${target}: ${session.error}`;
      else if (reached) observed = `${target} answered ${hostId}'s ping`;
      else if (outcome?.kind === 'unreachable')
        observed = `${hostId} could not find ${target} on its network`;
      else observed = `${hostId}'s ping to ${target} got no reply`;
      return { passed: reached === shouldReach, observed };
    },
  };
}

/** Host has an ARP entry for `ip`; with `ownerHostId`, it must point at that host's real MAC. */
export function arpEntry(
  hostId: string,
  ip: string,
  ownerHostId?: string,
  meta: CheckMeta = {},
): Check {
  const targetIp = parseIpv4(ip);
  return {
    id: meta.id ?? `arp:${hostId}:${ip}`,
    description:
      meta.description ??
      (ownerHostId
        ? `${hostId} maps ${ip} to ${ownerHostId}'s real MAC address`
        : `${hostId} has resolved ${ip}`),
    evaluate: (sim) => {
      const entry = sim
        .host(hostId)
        .arpTable()
        .find((e) => e.ip === targetIp);
      if (!entry) return { passed: false, observed: `${hostId} has no ARP entry for ${ip}` };
      const passed = ownerHostId === undefined || entry.mac === sim.host(ownerHostId).mac;
      return { passed, observed: `${hostId} maps ${ip} to ${entry.mac}` };
    },
  };
}

/** Switch has learned `hostId`'s MAC on `port`. */
export function macLearnedOn(
  switchId: string,
  hostId: string,
  port: string,
  meta: CheckMeta = {},
): Check {
  return {
    id: meta.id ?? `cam:${switchId}:${hostId}`,
    description: meta.description ?? `${switchId} knows that ${hostId} is on ${port}`,
    evaluate: (sim) => {
      const mac = sim.host(hostId).mac;
      const entry = sim
        .switchDevice(switchId)
        .macTable()
        .find((e) => e.mac === mac);
      return {
        passed: entry?.port === port,
        observed: entry
          ? `${switchId} has ${formatMacCisco(mac)} on ${entry.port}`
          : `${switchId} has not learned ${formatMacCisco(mac)}`,
      };
    },
  };
}

/** At least one captured frame matches — e.g. "an ARP request was broadcast". */
export function frameObserved(
  id: string,
  description: string,
  matches: (captured: CapturedFrame) => boolean,
): Check {
  return {
    id,
    description,
    evaluate: (sim) => {
      const count = sim.network.capture().filter(matches).length;
      return {
        passed: count > 0,
        observed: `${count} matching frame${count === 1 ? '' : 's'} captured`,
      };
    },
  };
}

export function customCheck(
  id: string,
  description: string,
  evaluate: (sim: Simulation) => CheckOutcome,
): Check {
  return { id, description, evaluate };
}

/**
 * No forwarding loops: the active links between switches and other devices form a tree.
 * (No Spanning Tree yet, so any loop of cables means a broadcast storm.)
 */
export function loopFree(meta: CheckMeta = {}): Check {
  return {
    id: meta.id ?? 'loop-free',
    description: meta.description ?? 'The network has no switching loop',
    evaluate: (sim) => {
      const parent = new Map<string, string>();
      const find = (id: string): string => {
        let root = id;
        while (parent.has(root) && parent.get(root) !== root) root = parent.get(root) as string;
        return root;
      };
      let loops = 0;
      for (const link of sim.network.allLinks()) {
        if (!sim.network.isLinkActive(link.id)) continue;
        const a = find(link.a.deviceId);
        const b = find(link.b.deviceId);
        if (a === b) loops++;
        else parent.set(a, b);
      }
      return {
        passed: loops === 0,
        observed:
          loops === 0
            ? 'Every device is reached by exactly one active path'
            : `${loops} redundant active path${loops === 1 ? '' : 's'} form${loops === 1 ? 's' : ''} a loop`,
      };
    },
  };
}

const TCP_OBSERVED: Readonly<Record<TcpOutcome, string>> = {
  open: 'the connection was accepted',
  refused: 'the connection was refused (nothing listening)',
  timeout: 'the connection attempt got no answer',
  unreachable: 'the destination was unreachable',
  filtered: 'a router rejected the connection',
  'no-route': 'there was no route to the destination',
};

/** Active probe: a TCP handshake to target:port must succeed (`open`) or fail (`closed`). */
export function tcpPort(
  hostId: string,
  target: string,
  port: number,
  expect: 'open' | 'closed',
  meta: CheckMeta = {},
): Check {
  const targetIp = parseIpv4(target);
  return {
    id: meta.id ?? `tcp-${expect}:${hostId}->${target}:${port}`,
    description:
      meta.description ??
      `${hostId} ${expect === 'open' ? 'can' : 'cannot'} open TCP port ${port} on ${target}`,
    evaluate: (sim) => {
      const session = sim.host(hostId).connect(targetIp, port, { timeoutMs: 3_000 });
      sim.runUntil(() => session.done, 6_000);
      const outcome = session.outcome ?? 'timeout';
      return {
        passed: (outcome === 'open') === (expect === 'open'),
        observed: `${hostId} → ${target}:${port}: ${TCP_OBSERVED[outcome]}`,
      };
    },
  };
}

/** Active probe: an HTTP GET returns 2xx, optionally with a body containing `contains`. */
export function httpServes(
  hostId: string,
  target: string,
  options: { readonly port?: number; readonly path?: string; readonly contains?: string } = {},
  meta: CheckMeta = {},
): Check {
  const targetIp = parseIpv4(target);
  const port = options.port ?? 80;
  const path = options.path ?? '/';
  return {
    id: meta.id ?? `http:${hostId}->${target}:${port}${path}`,
    description: meta.description ?? `${hostId} can load http://${target}:${port}${path}`,
    evaluate: (sim) => {
      const session = sim.host(hostId).connect(targetIp, port, {
        request: httpRequest(target, path),
        timeoutMs: 3_000,
      });
      sim.runUntil(() => session.done, 8_000);
      if (session.outcome !== 'open') {
        return {
          passed: false,
          observed: `${hostId} → ${target}:${port}: ${TCP_OBSERVED[session.outcome ?? 'timeout']}`,
        };
      }
      const response = parseHttpResponse(session.response);
      if (!response) return { passed: false, observed: 'the server sent no HTTP response' };
      const success = / 2\d\d /.test(`${response.status} `);
      const hasText = options.contains === undefined || response.body.includes(options.contains);
      return {
        passed: success && hasText,
        observed: `the server answered "${response.status.replace(/^HTTP\/1\.[01] /, '')}"${success && !hasText ? ' with a different page' : ''}`,
      };
    },
  };
}

/** Active probe: the host's configured DNS server resolves `name` (to `ip`, if given). */
export function dnsResolves(
  hostId: string,
  name: string,
  ip?: string,
  meta: CheckMeta = {},
): Check {
  const expected = ip === undefined ? null : parseIpv4(ip);
  return {
    id: meta.id ?? `dns:${hostId}:${normalizeName(name)}`,
    description: meta.description ?? `${hostId} can resolve ${name}`,
    evaluate: (sim) => {
      const lookup = sim.host(hostId).resolve(name);
      sim.runUntil(() => lookup.done, 3_000);
      const first = lookup.addresses[0];
      if (lookup.outcome !== 'resolved' || first === undefined) {
        const why: Record<string, string> = {
          nxdomain: 'the DNS server does not know that name',
          'no-server': `${hostId} has no DNS server configured`,
          timeout: 'the DNS server did not answer',
          unreachable: 'the DNS server is unreachable',
        };
        return { passed: false, observed: why[lookup.outcome ?? 'timeout'] ?? 'no answer' };
      }
      return {
        passed: expected === null || lookup.addresses.includes(expected),
        observed: `${name} resolved to ${lookup.addresses.map(formatIpv4).join(', ')}`,
      };
    },
  };
}

/** Passive: the host holds a DHCP lease, inside `subnet` if given. */
export function dhcpLeased(hostId: string, subnet?: string, meta: CheckMeta = {}): Check {
  const network = subnet === undefined ? null : parseCidr(subnet);
  return {
    id: meta.id ?? `dhcp:${hostId}`,
    description:
      meta.description ??
      `${hostId} got its address by DHCP${network ? ` in ${formatCidr(network)}` : ''}`,
    evaluate: (sim) => {
      const lease = sim.host(hostId).lease;
      if (!lease) return { passed: false, observed: `${hostId} has no DHCP lease` };
      return {
        passed: network === null || inSubnet(lease.address.address, network),
        observed: `${hostId} leased ${formatCidr(lease.address)} from ${formatIpv4(lease.server)}`,
      };
    },
  };
}

/** Passive: an access list is applied to a router interface in the given direction. */
export function aclApplied(
  routerId: string,
  port: string,
  direction: 'in' | 'out',
  meta: CheckMeta = {},
): Check {
  return {
    id: meta.id ?? `acl:${routerId}:${port}:${direction}`,
    description:
      meta.description ??
      `${routerId} filters traffic ${direction === 'in' ? 'entering' : 'leaving'} ${port}`,
    evaluate: (sim) => {
      const router = sim.router(routerId);
      const number = router.accessGroup(port, direction);
      if (number === null)
        return { passed: false, observed: `${port} has no ${direction}bound access list` };
      const exists = (router.accessList(number)?.entries.length ?? 0) > 0;
      return {
        passed: exists,
        observed: exists
          ? `access list ${number} filters ${port} ${direction}bound`
          : `${port} uses access list ${number}, which has no entries`,
      };
    },
  };
}

/** Passive: the router holds a NAT translation for this inside address. */
export function natTranslates(routerId: string, insideIp: string, meta: CheckMeta = {}): Check {
  const inside = parseIpv4(insideIp);
  return {
    id: meta.id ?? `nat:${routerId}:${insideIp}`,
    description: meta.description ?? `${routerId} translates traffic from ${insideIp}`,
    evaluate: (sim) => {
      const t = sim
        .router(routerId)
        .nat.translations()
        .find((x) => x.insideLocal.ip === inside);
      return {
        passed: t !== undefined,
        observed: t
          ? `${insideIp} appears outside as ${formatIpv4(t.insideGlobal.ip)}`
          : `${routerId} has no translation for ${insideIp}`,
      };
    },
  };
}

/** Name of the device that really owns a MAC address, for observations. */
function macOwner(sim: Simulation, mac: string): string | null {
  for (const device of sim.devices()) {
    if (device instanceof Host && device.mac === mac) return device.name;
    if (device instanceof Router && device.interfaceList().some((i) => i.mac === mac)) {
      return device.name;
    }
  }
  return null;
}

/** The MAC that really belongs to `ip` (a host or a router interface), if any. */
function realMacOf(sim: Simulation, ip: number): string | null {
  for (const device of sim.devices()) {
    if (device instanceof Host && device.address?.address === ip) return device.mac;
    if (device instanceof Router) {
      const iface = device.interfaceList().find((i) => i.address?.address === ip);
      if (iface) return iface.mac;
    }
  }
  return null;
}

/**
 * Passive: the host's ARP entry for `ip` points at the device that really owns it (`genuine`),
 * or at someone else (`poisoned`). No entry fails either way.
 */
export function arpGenuine(
  hostId: string,
  ip: string,
  expect: 'genuine' | 'poisoned' = 'genuine',
  meta: CheckMeta = {},
): Check {
  const targetIp = parseIpv4(ip);
  return {
    id: meta.id ?? `arp-${expect}:${hostId}:${ip}`,
    description:
      meta.description ??
      (expect === 'genuine'
        ? `${hostId}'s ARP entry for ${ip} points at the real owner`
        : `${hostId}'s ARP entry for ${ip} has been poisoned`),
    evaluate: (sim) => {
      const entry = sim
        .host(hostId)
        .arpTable()
        .find((e) => e.ip === targetIp);
      if (!entry) return { passed: false, observed: `${hostId} has no ARP entry for ${ip}` };
      const genuine = entry.mac === realMacOf(sim, targetIp);
      const owner = macOwner(sim, entry.mac);
      return {
        passed: genuine === (expect === 'genuine'),
        observed: `${hostId} maps ${ip} to ${entry.mac}${owner ? ` (${owner})` : ' (unknown device)'}`,
      };
    },
  };
}

/** Passive: the IDS sensor on `sensorId` raised (or did not raise) a matching alert. */
export function idsAlerted(
  sensorId: string,
  match: { readonly sid?: number; readonly src?: string } = {},
  expect: 'alert' | 'none' = 'alert',
  meta: CheckMeta = {},
): Check {
  const src = match.src === undefined ? null : parseIpv4(match.src);
  const what = `${match.sid !== undefined ? ` for rule ${match.sid}` : ''}${match.src ? ` about ${match.src}` : ''}`;
  return {
    id: meta.id ?? `ids-${expect}:${sensorId}:${match.sid ?? '*'}:${match.src ?? '*'}`,
    description:
      meta.description ??
      (expect === 'alert'
        ? `${sensorId}'s IDS raised an alert${what}`
        : `${sensorId}'s IDS raised no alert${what}`),
    evaluate: (sim) => {
      const sensor = idsSensor(sim, sensorId);
      if (!sensor) return { passed: false, observed: `${sensorId} is not an IDS sensor` };
      const alerts = sensor.alerts.filter(
        (a) => (match.sid === undefined || a.sid === match.sid) && (src === null || a.src === src),
      );
      return {
        passed: alerts.length > 0 === (expect === 'alert'),
        observed: `${sensorId} has ${alerts.length} matching alert${alerts.length === 1 ? '' : 's'} (${sensor.alerts.length} in total, ${sensor.rules.length} rule${sensor.rules.length === 1 ? '' : 's'} loaded)`,
      };
    },
  };
}

/** Passive: port security is on for a switch port, allowing at most `maximum` MACs if given. */
export function portSecured(
  switchId: string,
  port: string,
  maximum?: number,
  meta: CheckMeta = {},
): Check {
  return {
    id: meta.id ?? `port-security:${switchId}:${port}`,
    description:
      meta.description ??
      `${switchId} ${port} limits which MAC addresses may use it${maximum !== undefined ? ` (at most ${maximum})` : ''}`,
    evaluate: (sim) => {
      const s = sim.switchDevice(switchId).portSecurity(port);
      if (!s.enabled) return { passed: false, observed: `port security is off on ${port}` };
      return {
        passed: maximum === undefined || s.maximum <= maximum,
        observed: `${port} allows ${s.maximum} MAC address${s.maximum === 1 ? '' : 'es'} and has seen ${s.violations} violation${s.violations === 1 ? '' : 's'}`,
      };
    },
  };
}

/** Passive: the host's DHCP lease came from this server. */
export function leasedFrom(hostId: string, server: string, meta: CheckMeta = {}): Check {
  const expected = parseIpv4(server);
  return {
    id: meta.id ?? `dhcp-server:${hostId}`,
    description: meta.description ?? `${hostId} got its lease from the legitimate DHCP server`,
    evaluate: (sim) => {
      const lease = sim.host(hostId).lease;
      if (!lease) return { passed: false, observed: `${hostId} has no DHCP lease` };
      return {
        passed: lease.server === expected,
        observed: `${hostId} leased ${formatCidr(lease.address)} from ${formatIpv4(lease.server)}`,
      };
    },
  };
}
