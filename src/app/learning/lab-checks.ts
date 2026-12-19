import {
  CapturedFrame,
  Check,
  GradeReport,
  Simulation,
  aclApplied,
  arpEntry,
  arpGenuine,
  buildSimulation,
  dhcpLeased,
  dnsResolves,
  formatIpv4,
  grade,
  hostCanReach,
  hostCannotReach,
  hostHasAddress,
  hostHasGateway,
  httpServes,
  idsAlerted,
  leasedFrom,
  loopFree,
  macLearnedOn,
  natTranslates,
  portSecured,
  runCommand,
  tcpPort,
} from '@netops/sim-engine';
import { LabCheckSpec, LabCommand, LabStep } from './mission.model';

/** Turns declarative lab checks into engine checks. Descriptions come from content, never defaults. */
export function toEngineCheck(spec: LabCheckSpec, index: number): Check {
  const meta = { id: `check-${index + 1}`, description: spec.description };
  switch (spec.type) {
    case 'host-address':
      return hostHasAddress(spec.host, spec.cidr, meta);
    case 'host-gateway':
      return hostHasGateway(spec.host, spec.gateway, meta);
    case 'reach':
      return hostCanReach(spec.from, spec.to, meta);
    case 'no-reach':
      return hostCannotReach(spec.from, spec.to, meta);
    case 'arp-entry':
      return arpEntry(spec.host, spec.ip, spec.owner, meta);
    case 'mac-learned':
      return macLearnedOn(spec.switchId, spec.host, spec.port, meta);
    case 'loop-free':
      return loopFree(meta);
    case 'tcp-port':
      return tcpPort(spec.from, spec.to, spec.port, spec.expect, meta);
    case 'http':
      return httpServes(
        spec.from,
        spec.to,
        { port: spec.port, path: spec.path, contains: spec.contains },
        meta,
      );
    case 'dns-resolves':
      return dnsResolves(spec.host, spec.name, spec.ip, meta);
    case 'dhcp-leased':
      return dhcpLeased(spec.host, spec.subnet, meta);
    case 'acl-applied':
      return aclApplied(spec.routerId, spec.port, spec.direction, meta);
    case 'nat-translates':
      return natTranslates(spec.routerId, spec.insideIp, meta);
    case 'arp-genuine':
      return arpGenuine(spec.host, spec.ip, spec.expect, meta);
    case 'ids-alert':
      return idsAlerted(spec.sensor, { sid: spec.sid, src: spec.src }, spec.expect, meta);
    case 'port-security':
      return portSecured(spec.switchId, spec.port, spec.maximum, meta);
    case 'dhcp-server':
      return leasedFrom(spec.host, spec.server, meta);
  }
}

export function gradeLab(sim: Simulation, lab: LabStep): GradeReport {
  return grade(sim, lab.checks.map(toEngineCheck));
}

/** Checks that send their own test traffic when graded; the rest only read the network. */
const PROBES: ReadonlySet<LabCheckSpec['type']> = new Set([
  'reach',
  'no-reach',
  'tcp-port',
  'http',
  'dns-resolves',
]);

/**
 * Has the student's own traffic shown this probe's result? Live tracking ticks a probe only
 * when it would pass now AND the student tested it: configuring pc2 is not the same as
 * seeing pc2 answer a ping. Passive checks need no evidence.
 */
export function demonstrated(spec: LabCheckSpec, capture: readonly CapturedFrame[]): boolean {
  if (!PROBES.has(spec.type)) return true;
  return capture.some(({ from, to, frame }) => {
    const p = frame.payload;
    if (p.kind !== 'ipv4') return false;
    const t = p.payload;
    const src = formatIpv4(p.src);
    const dst = formatIpv4(p.dst);
    switch (spec.type) {
      case 'reach': // an echo reply from the target arrived at the host
        return (
          t.protocol === 'icmp' &&
          t.type === 'echo-reply' &&
          src === spec.to &&
          to.deviceId === spec.from
        );
      case 'no-reach': // the host tried; that it got no answer is the live grade's job
        return (
          t.protocol === 'icmp' &&
          t.type === 'echo-request' &&
          dst === spec.to &&
          from.deviceId === spec.from
        );
      case 'tcp-port':
        return (
          t.protocol === 'tcp' &&
          (spec.expect === 'open'
            ? src === spec.to &&
              t.srcPort === spec.port &&
              t.flags.syn === true &&
              t.flags.ack === true &&
              to.deviceId === spec.from
            : dst === spec.to && t.dstPort === spec.port && from.deviceId === spec.from)
        );
      case 'http': // the server sent data back to the host
        return (
          t.protocol === 'tcp' &&
          src === spec.to &&
          t.srcPort === (spec.port ?? 80) &&
          t.data !== '' &&
          to.deviceId === spec.from
        );
      case 'dns-resolves': // a DNS answer reached the host
        return t.protocol === 'udp' && t.data.app === 'dns' && to.deviceId === spec.host;
      default:
        return true;
    }
  });
}

/**
 * Live objective marks. `copy` is a rebuild of the student's network that may be probed freely;
 * `live` is the real one, read only for its capture. Passive checks run first on the copy, so
 * probe traffic (ARP, MAC learning) cannot make them pass early.
 */
export function previewLab(live: Simulation, copy: Simulation, lab: LabStep): GradeReport {
  const checks = lab.checks.map(toEngineCheck);
  const order = lab.checks
    .map((spec, i) => ({ probe: PROBES.has(spec.type), i }))
    .sort((a, b) => Number(a.probe) - Number(b.probe))
    .map(({ i }) => i);
  const graded = grade(
    copy,
    order.map((i) => checks[i] as Check),
  ).results;
  const capture = live.network.capture();
  const results = lab.checks.map((spec, i) => {
    const result = graded[order.indexOf(i)] as GradeReport['results'][number];
    return { ...result, passed: result.passed && demonstrated(spec, capture) };
  });
  const met = results.filter((r) => r.passed).length;
  return { score: met / results.length, passed: met === results.length, results };
}

export function startLab(lab: LabStep): Simulation {
  return buildSimulation(lab.scenario);
}

/** Runs commands in order; returns the first failing command, or null if all succeeded. */
export function runCommands(sim: Simulation, commands: readonly LabCommand[]): LabCommand | null {
  for (const command of commands) {
    if (!runCommand(sim, command.device, command.command).ok) return command;
  }
  return null;
}
