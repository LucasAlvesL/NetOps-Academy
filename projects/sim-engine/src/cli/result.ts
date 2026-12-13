/** Result of one command: the lines a terminal shows, and whether it succeeded (exit code 0). */
export interface CliResult {
  readonly ok: boolean;
  readonly output: readonly string[];
}

export function ok(output: readonly string[] = []): CliResult {
  return { ok: true, output };
}

export function fail(output: readonly string[]): CliResult {
  return { ok: false, output };
}
