import type {
  CliResult,
  CompletionResult,
  GradeReport,
  InspectedFrame,
  NetworkSnapshot,
} from '@netops/sim-engine';
import type { GuidedStep, LabStep } from '../learning/mission.model';

/** Anything that runs a live simulator: a graded lab, or a guided "Try it" step (no grading). */
export type LiveStep = LabStep | GuidedStep;

/**
 * Messages between the UI and the lab runtime. Everything here is plain data, so it can cross
 * a Web Worker boundary via structured clone.
 */

/** One captured frame as the packet list shows it. Decoded bytes are fetched on demand. */
export interface CaptureEntry {
  readonly seq: number;
  readonly time: number;
  readonly linkId: string;
  readonly from: string;
  readonly to: string;
  readonly protocol: 'ARP' | 'ICMP' | 'UDP' | 'TCP' | 'DHCP' | 'DNS' | 'HTTP';
  readonly source: string;
  readonly destination: string;
  readonly info: string;
}

/** State after any change: the network, frames captured since the previous update, busy links. */
export interface LabUpdate {
  readonly snapshot: NetworkSnapshot;
  readonly frames: readonly CaptureEntry[];
  /** Links that carried frames during this change, for the topology animation. */
  readonly activeLinks: readonly string[];
}

export interface CommandResponse extends LabUpdate {
  readonly result: CliResult;
}

export interface GradeResponse extends LabUpdate {
  readonly report: GradeReport;
}

export type LabRequest =
  | { readonly type: 'start'; readonly lab: LiveStep }
  | { readonly type: 'command'; readonly device: string; readonly line: string }
  | { readonly type: 'complete'; readonly device: string; readonly line: string }
  | { readonly type: 'grade' }
  | { readonly type: 'preview' }
  | { readonly type: 'inspect'; readonly seq: number };

export interface LabResponseMap {
  readonly start: LabUpdate;
  readonly command: CommandResponse;
  readonly complete: CompletionResult;
  readonly grade: GradeResponse;
  readonly preview: GradeReport;
  readonly inspect: InspectedFrame | null;
}

export type WorkerRequest = LabRequest & { readonly id: number };

export type WorkerResponse =
  | { readonly id: number; readonly ok: true; readonly value: unknown }
  | { readonly id: number; readonly ok: false; readonly error: string };
