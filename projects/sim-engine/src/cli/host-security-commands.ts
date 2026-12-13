import { formatIpv4 } from '../addressing/ipv4';
import { compileFilter } from '../analysis/capture-filter';
import { summarizeFlows, uniqueFrames } from '../analysis/flows';
import { HOST_PORT, Host } from '../devices/host';
import { IdsSensor, formatAlert, idsSensor } from '../defense/ids';
import { CapturedFrame } from '../network';
import { describeFrame } from '../packets';
import { Simulation } from '../simulation';
import { CliResult, fail, ok } from './result';

/**
 * Analyst commands on hosts: tcpdump, flows and (on IDS sensors) ids. The capture is
 * retroactive: commands show frames already seen. A host sees its own link; an IDS sensor sees
 * everything its tap watches, like a SPAN port.
 */
export const SECURITY_HELP = [
  '  tcpdump [-e] [-c <n>] [filter]       show recent frames (filter: tcp port 22, host 10.0.0.5...)',
  '  flows [filter]                       top talkers and conversations',
];
export const IDS_HELP = [
  '  ids rules | alerts [-c <n>] | add <rule> | del <sid> | clear   manage the IDS sensor',
];

export const MAX_TCPDUMP_LINES = 200;

function visibleFrames(sim: Simulation, host: Host): { label: string; frames: CapturedFrame[] } {
  const sensor = idsSensor(sim, host.id);
  if (sensor) {
    return {
      label: sensor.watch.length ? `tap (${sensor.watch.join(', ')})` : 'tap (all links)',
      frames: uniqueFrames(sim.network.capture().filter((c) => sensor.sees(c))),
    };
  }
  const mine = (c: CapturedFrame): boolean =>
    (c.from.deviceId === host.id && c.from.port === HOST_PORT) ||
    (c.to.deviceId === host.id && c.to.port === HOST_PORT);
  return { label: HOST_PORT, frames: uniqueFrames(sim.network.capture().filter(mine)) };
}

export function tcpdumpCommand(sim: Simulation, host: Host, args: readonly string[]): CliResult {
  let count = 20;
  let showMacs = false;
  const filterWords: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] as string;
    if (arg === '-c') {
      const value = args[++i];
      if (value === undefined || !/^\d+$/.test(value) || +value < 1 || +value > MAX_TCPDUMP_LINES) {
        return fail([`tcpdump: invalid packet count (1-${MAX_TCPDUMP_LINES})`]);
      }
      count = Number(value);
    } else if (arg === '-e') showMacs = true;
    else if (arg === '-n' || arg === '-nn') continue;
    else if (arg === '-i')
      i++; // one interface only
    else if (arg.startsWith('-')) return fail([`tcpdump: invalid option -- '${arg.slice(1)}'`]);
    else filterWords.push(arg);
  }
  const filter = compileFilter(filterWords.join(' '));
  const { label, frames } = visibleFrames(sim, host);
  const matching = frames.filter((c) => filter(c.frame));
  const shown = matching.slice(-count);
  return ok([
    `tcpdump: listening on ${label}, showing the last ${count} matching frames`,
    ...shown.map(
      (c) =>
        `${(c.time / 1000).toFixed(3)} ${showMacs ? `${c.frame.src} > ${c.frame.dst}, ` : ''}${describeFrame(c.frame)}`,
    ),
    `${shown.length} packets shown (${matching.length} matched the filter)`,
  ]);
}

export function flowsCommand(sim: Simulation, host: Host, args: readonly string[]): CliResult {
  const filter = compileFilter(args.join(' '));
  const { frames } = visibleFrames(sim, host);
  const summary = summarizeFlows(frames.filter((c) => filter(c.frame)));
  const end = (ip: number, port: number | null): string =>
    port === null ? formatIpv4(ip) : `${formatIpv4(ip)}:${port}`;
  return ok([
    `${summary.frames} frames`,
    '',
    'Top talkers         Sent  Received',
    ...summary.talkers
      .slice(0, 5)
      .map(
        (t) =>
          `${formatIpv4(t.ip).padEnd(18)}${String(t.sent).padStart(5)}${String(t.received).padStart(10)}`,
      ),
    '',
    'Conversations                                    Proto  Frames  Duration',
    ...summary.conversations
      .slice(0, 10)
      .map(
        (c) =>
          `${`${end(c.a, c.aPort)} <-> ${end(c.b, c.bPort)}`.padEnd(49)}${c.protocol.padEnd(7)}${String(c.frames).padStart(6)}  ${((c.last - c.first) / 1000).toFixed(3)}s`,
      ),
  ]);
}

export function idsCommand(sim: Simulation, host: Host, args: readonly string[]): CliResult {
  const sensor = idsSensor(sim, host.id);
  if (!sensor) return fail(['ids: command not found (this host is not an IDS sensor)']);
  const [action, ...rest] = args;
  switch (action) {
    case 'rules':
      return ok(rulesList(sensor));
    case 'alerts': {
      let count = 20;
      if (rest[0] === '-c') {
        const n = Number(rest[1]);
        if (!Number.isInteger(n) || n < 1 || n > 200) return fail(['ids: count must be 1-200']);
        count = n;
      }
      const alerts = sensor.alerts.slice(-count);
      return ok(alerts.length ? alerts.map(formatAlert) : ['No alerts.']);
    }
    case 'add': {
      const rule = sensor.addRule(rest.join(' '));
      return ok([`Rule added (sid ${rule.sid}). It applies to traffic from now on.`]);
    }
    case 'del': {
      const sid = Number(rest[0]);
      return sensor.removeRule(sid) ? ok() : fail([`ids: no rule with sid ${rest[0] ?? ''}`]);
    }
    case 'clear':
      sensor.clearAlerts();
      return ok();
    default:
      return fail(['usage: ids rules | alerts [-c n] | add <rule> | del <sid> | clear']);
  }
}

function rulesList(sensor: IdsSensor): string[] {
  return sensor.rules.length ? sensor.rules.map((r) => r.text) : ['No rules loaded.'];
}
