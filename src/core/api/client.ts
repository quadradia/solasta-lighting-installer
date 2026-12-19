/**
 * Calls the Solasta API and unwraps its DSM envelopes. Plain TypeScript with no browser or
 * React Native imports, so the web app and a native app share it as is.
 */

/** The Solasta API's response wrapper (DSMEnvelopeDto on the server). */
export interface DsmEnvelope<T> {
  uniqueIEID: string
  errorIEID: string
  apiTraceId?: string | null
  message: string
  code: number
  validationErrors?: Record<string, string[]> | null
  payload?: T | null
}

/**
 * A failed API call, with the envelope's message and field errors, and the two ids to look it up in
 * the API logs: `errorId` (the envelope's errorIEID) and `traceId` (the request's Api-Trace-Id).
 * Status 0 means the API could not be reached (no signal, server down).
 */
export class ApiError extends Error {
  readonly status: number
  readonly validationErrors: Record<string, string[]>
  readonly traceId?: string
  readonly errorId?: string

  constructor(
    status: number,
    message: string,
    validationErrors?: Record<string, string[]> | null,
    traceId?: string | null,
    errorId?: string | null,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.validationErrors = validationErrors ?? {}
    this.traceId = traceId ?? undefined
    this.errorId = errorId || undefined
  }

  /** True when the request never got an answer, so it is worth trying again later. */
  get isNetworkError(): boolean {
    return this.status === 0
  }

  /** One readable line per field error, or the message when there are none. */
  get details(): string[] {
    const fields = Object.values(this.validationErrors).flat()
    return fields.length > 0 ? fields : [this.message]
  }
}

export type Query = Record<string, string | number | boolean | undefined | null>

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  query?: Query
  body?: unknown
  signal?: AbortSignal
}

export interface ApiClientOptions {
  /** API root, for example https://api.mysolasta.com (a trailing slash is ignored). */
  baseUrl: string
  /** The signed-in person's access token, or null when signed out. */
  getAccessToken: () => Promise<string | null>
  /** Called once when the API answers 401, so the app can send the person to sign in. */
  onUnauthorized?: () => void
  /** Defaults to the global fetch; tests pass their own. */
  fetch?: typeof fetch
}

export interface ApiClient {
  request<T>(path: string, options?: RequestOptions): Promise<T>
}

const statusMessages: Record<number, string> = {
  401: 'Your sign-in has expired. Sign in again.',
  403: 'Your login is not linked to a Solasta team member. Ask the office to link it.',
  404: 'Not found. It may have been removed or belong to someone else.',
  409: 'Someone else changed this since you opened it. Reload and try again.',
}

export function buildUrl(baseUrl: string, path: string, query?: Query): string {
  const root = baseUrl.replace(/\/+$/, '')
  const params = Object.entries(query ?? {})
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
  return `${root}/${path.replace(/^\/+/, '')}${params.length ? `?${params.join('&')}` : ''}`
}

export function createApiClient(options: ApiClientOptions): ApiClient {
  const doFetch = options.fetch ?? ((input, init) => fetch(input, init))

  async function request<T>(path: string, { method = 'GET', query, body, signal }: RequestOptions = {}): Promise<T> {
    const token = await options.getAccessToken()
    let response: Response
    try {
      response = await doFetch(buildUrl(options.baseUrl, path, query), {
        method,
        signal,
        headers: {
          Accept: 'application/json',
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch (error) {
      if ((error as { name?: string })?.name === 'AbortError') throw error
      throw new ApiError(0, 'Could not reach Solasta. Check your signal and try again.')
    }

    const text = await response.text()
    let envelope: DsmEnvelope<T> | undefined
    try {
      envelope = text ? (JSON.parse(text) as DsmEnvelope<T>) : undefined
    } catch {
      envelope = undefined
    }
    const traceId = envelope?.apiTraceId || response.headers.get('Api-Trace-Id')

    if (!response.ok) {
      if (response.status === 401) options.onUnauthorized?.()
      const fallback = statusMessages[response.status] ?? `Solasta answered with an error (${response.status}).`
      // The API labels server faults with a generic validation message; a plain one reads better.
      const keepMessage = response.status < 500 && response.status !== 401 && response.status !== 403 && envelope?.message
      throw new ApiError(
        response.status,
        keepMessage ? envelope!.message : fallback,
        envelope?.validationErrors,
        traceId,
        envelope?.errorIEID,
      )
    }

    return (envelope?.payload ?? undefined) as T
  }

  return { request }
}
