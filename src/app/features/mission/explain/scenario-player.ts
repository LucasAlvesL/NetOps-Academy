import { InjectionToken } from '@angular/core';
import type {
  ReplayBeatInput,
  ReplayFrame,
  ReplayTable,
  ReplayWatch,
  ScenarioRecording,
} from '@netops/sim-engine/replay/recorder';
import type { ScenarioSpec } from '@netops/sim-engine';

/** Records a scenario. The default loads the engine lazily, so it stays out of lesson chunks. */
export type ScenarioRecorder = (
  spec: ScenarioSpec,
  beats: readonly ReplayBeatInput[],
  watch: readonly ReplayWatch[],
) => Promise<ScenarioRecording>;

export const SCENARIO_RECORDER = new InjectionToken<ScenarioRecorder>('SCENARIO_RECORDER', {
  providedIn: 'root',
  factory: () => async (spec, beats, watch) => {
    const { recordScenario } = await import('@netops/sim-engine/replay/recorder');
    return recordScenario(spec, beats, watch);
  },
});

/** One step of the animation: a frame on the wire, or a beat that sent nothing. */
export interface ReplayMoment {
  readonly beat: number;
  readonly frame: ReplayFrame | null;
  readonly tables: readonly ReplayTable[];
}

export function buildMoments(recording: ScenarioRecording): readonly ReplayMoment[] {
  return recording.beats.flatMap((beat, index): ReplayMoment[] =>
    beat.frames.length === 0
      ? [{ beat: index, frame: null, tables: beat.tables }]
      : beat.frames.map((frame) => ({ beat: index, frame, tables: frame.tables })),
  );
}

export interface ShownTable extends ReplayTable {
  /** Per row: added or changed since the previous moment. */
  readonly fresh: readonly boolean[];
}

/** Tables at a moment (index -1 = before the first beat), marking rows new since the last one. */
export function tablesAt(
  recording: ScenarioRecording,
  moments: readonly ReplayMoment[],
  index: number,
): readonly ShownTable[] {
  const current = index < 0 ? recording.initialTables : (moments[index]?.tables ?? []);
  const previous = index <= 0 ? recording.initialTables : (moments[index - 1]?.tables ?? []);
  return current.map((table, i) => {
    const before = new Set((previous[i]?.rows ?? []).map((row) => row.join('|')));
    return {
      ...table,
      fresh:
        index < 0 ? table.rows.map(() => false) : table.rows.map((r) => !before.has(r.join('|'))),
    };
  });
}

export const PROTOCOL_LABELS: Readonly<Record<ReplayFrame['protocol'], string>> = {
  arp: 'ARP',
  icmp: 'ICMP (ping)',
  tcp: 'TCP',
  http: 'HTTP',
  udp: 'UDP',
  dhcp: 'DHCP',
  dns: 'DNS',
};

export const TABLE_LABELS: Readonly<Record<ReplayTable['table'], string>> = {
  mac: 'MAC address table',
  arp: 'ARP cache',
  routes: 'Routing table',
};
