import axios, { AxiosError } from 'axios';

import { env } from '@/lib/env';

/**
 * Shared axios instance for the V3 Care API.
 *
 * Two things are deliberate here:
 *  - `Accept: application/json`, without which Laravel answers an expired or
 *    unauthenticated request with a 302 to its login page instead of JSON.
 *  - explicit timeouts, so a stalled connection surfaces as an error the screen
 *    can show rather than a spinner that never stops.
 */
export const apiClient = axios.create({
  baseURL: `${env.apiUrl}/api`,
  timeout: 30_000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

/** An error already carrying a message that is safe to show the user. */
export class ApiError extends Error {
  readonly status?: number;
  readonly code?: number;

  constructor(message: string, options?: { status?: number; code?: number }) {
    super(message);
    this.name = 'ApiError';
    this.status = options?.status;
    this.code = options?.code;
  }
}

/**
 * Turns anything thrown by a request into a sentence worth showing on screen.
 * Screens should never render a raw AxiosError.
 */
export function friendlyMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ msg?: string; message?: string }>;

    if (axiosError.code === 'ECONNABORTED' || axiosError.code === 'ETIMEDOUT') {
      return 'The server is taking too long to respond. Please try again.';
    }
    if (axiosError.code === 'ERR_NETWORK' || !axiosError.response) {
      return 'Unable to reach V3 Care. Please check your internet connection.';
    }

    const status = axiosError.response.status;
    const body = axiosError.response.data;

    if (typeof body?.msg === 'string' && body.msg.trim().length > 0) return body.msg;
    if (typeof body?.message === 'string' && body.message.trim().length > 0) return body.message;

    if (status === 401 || status === 403) {
      return 'Your session has expired. Please verify your mobile number again.';
    }
    if (status === 404) return 'We could not find what you were looking for.';
    if (status >= 500) {
      return 'V3 Care is temporarily unavailable. Please try again in a few minutes.';
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) return error.message;
  return 'Something went wrong. Please try again.';
}

/**
 * Several endpoints answer 200 with `{ code: 4xx, msg }` in the body rather than
 * an HTTP error. Callers that need the code handle it themselves; this is for
 * the ones that just want success-or-throw.
 */
export function unwrapEnvelope<T extends { code?: number; msg?: string }>(body: T): T {
  const code = body?.code;
  if (typeof code === 'number' && code !== 200) {
    throw new ApiError(body?.msg?.trim() || 'Request failed. Please try again.', { code });
  }
  return body;
}
