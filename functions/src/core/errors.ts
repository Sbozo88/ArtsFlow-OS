import { HttpsError } from 'firebase-functions/v2/https';

export type TrustedErrorCode =
  | 'unauthenticated'
  | 'unauthorized'
  | 'invalid-input'
  | 'conflict'
  | 'not-found'
  | 'rate-limited'
  | 'dependency-failure'
  | 'internal-error';

export class TrustedError extends Error {
  constructor(
    public readonly code: TrustedErrorCode,
    message: string,
    public readonly safeDetails?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'TrustedError';
  }
}

const httpsCode = {
  unauthenticated: 'unauthenticated',
  unauthorized: 'permission-denied',
  'invalid-input': 'invalid-argument',
  conflict: 'already-exists',
  'not-found': 'not-found',
  'rate-limited': 'resource-exhausted',
  'dependency-failure': 'unavailable',
  'internal-error': 'internal',
} as const;

export function toHttpsError(error: unknown): HttpsError {
  if (error instanceof TrustedError) {
    return new HttpsError(httpsCode[error.code], error.message, error.safeDetails);
  }
  return new HttpsError('internal', 'The trusted operation could not be completed.');
}
