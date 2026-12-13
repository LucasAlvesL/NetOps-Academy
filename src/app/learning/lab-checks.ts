import {
  Check,
  GradeReport,
  Simulation,
  aclApplied,
  arpEntry,
  arpGenuine,
  buildSimulation,
  dhcpLeased,
  dnsResolves,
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
