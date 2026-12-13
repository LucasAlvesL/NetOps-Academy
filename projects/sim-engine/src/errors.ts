export type SimErrorCode =
  | 'invalid-address'
  | 'invalid-argument'
  | 'invalid-scenario'
  | 'unknown-device'
  | 'unknown-port'
  | 'port-in-use';

/**
 * Expected, user-facing failure (bad address, unknown device, invalid lab definition).
 * Messages are written for students: the CLI shows them verbatim.
 */
export class SimError extends Error {
  readonly code: SimErrorCode;

  constructor(code: SimErrorCode, message: string) {
    super(message);
    this.name = 'SimError';
    this.code = code;
  }
}
