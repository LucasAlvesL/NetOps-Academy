/**
 * @netops/sim-engine — framework-free network simulation engine.
 *
 * Rules for this library:
 *  - No Angular, RxJS or DOM APIs (tsconfig has no DOM lib; it will not compile).
 *  - Deterministic: all randomness flows through a seeded Rng, all time through the Scheduler.
 *  - Student-facing errors are SimErrors with readable messages.
 */
export const ENGINE_VERSION = '0.5.0';

export { SimError } from './errors';
export type { SimErrorCode } from './errors';
export { createRng } from './rng';
export type { Rng } from './rng';

export * from './addressing/ipv4';
export * from './addressing/mac';
export * from './packets';
export { Scheduler, DEFAULT_MAX_EVENTS } from './scheduler';
export type { RunResult, StopReason, TimeMs } from './scheduler';
export * from './network';
export * from './devices/host';
export * from './devices/switch';
export { Simulation } from './simulation';
export type { AddHostOptions, AddSwitchOptions, SimulationOptions } from './simulation';
export * from './scenario';

export { runCommand, MAX_COMMAND_LENGTH } from './cli/cli';
export type { CliResult } from './cli/result';
export * from './grading/checks';
export * from './inspect/frame-bytes';
export * from './snapshot';
export * from './devices/router';
export { completeCommand, promptFor } from './cli/cli';
export type { CompletionCandidate, CompletionResult } from './cli/complete';
export { longInterfaceName, resolveInterface } from './cli/ios';
export type { AddRouterOptions } from './simulation';
export * from './analysis/capture-filter';
export * from './analysis/flows';
export * from './attacks/attacks';
export * from './defense/ids';
