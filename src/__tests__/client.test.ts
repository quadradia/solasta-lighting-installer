import { ApiError, buildUrl, createApiClient } from '../core/api/client'
import { meApi } from '../core/api/me'

async function failure(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise
  } catch (error) {
    return error as ApiError
  }
  throw new Error('Expected the request to fail.')
}

function response(status: number, body?: unknown, headers: Record<string, string> = {}) {
  return new Response(body === undefined ? '' : JSON.stringify(body), { status, headers })
}

describe('buildUrl', () => {
  it('joins the root and path and drops empty query values', () => {
    expect(buildUrl('https://api.test/', '/api/me/jobs', { status: 'Open', from: '', to: undefined })).toBe(
      'https://api.test/api/me/jobs?status=Open',
    )
  })
})

describe('createApiClient', () => {
  it('sends the bearer token and returns the envelope payload', async () => {
    const fetch = jest.fn().mockResolvedValue(response(200, { payload: [{ job: { proxy: 'WKJB:1' } }], message: 'ok', code: 0 }))
    const api = meApi(createApiClient({ baseUrl: 'https://api.test', getAccessToken: async () => 'tok', fetch }))

    const jobs = await api.jobs({ status: 'Open' })

    expect(jobs).toHaveLength(1)
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('https://api.test/api/me/jobs?status=Open')
    expect(init.headers.Authorization).toBe('Bearer tok')
  })

  it('posts a work day as JSON', async () => {
    const fetch = jest.fn().mockResolvedValue(response(200, { payload: { proxy: 'WKWL:9' } }))
    const api = meApi(createApiClient({ baseUrl: 'https://api.test', getAccessToken: async () => null, fetch }))

    await api.logWorkDay('WKJB:1', { workDate: '2026-12-19', dayOutcome: 'Full' })

    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('https://api.test/api/me/jobs/WKJB%3A1/work-logs')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ workDate: '2026-12-19', dayOutcome: 'Full' })
    expect(init.headers.Authorization).toBeUndefined()
  })

  it('turns a validation answer into an ApiError with field errors and ids', async () => {
    const fetch = jest.fn().mockResolvedValue(
      response(400, { message: 'Invalid', errorIEID: 'E1', apiTraceId: 'T1', validationErrors: { workDate: ['Already logged.'] } }),
    )
    const client = createApiClient({ baseUrl: 'https://api.test', getAccessToken: async () => 'tok', fetch })

    const error = await failure(client.request('api/me'))

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
    expect(error.details).toEqual(['Already logged.'])
    expect(error.errorId).toBe('E1')
    expect(error.traceId).toBe('T1')
  })

  it('explains a login with no team member (403) in plain words', async () => {
    const fetch = jest.fn().mockResolvedValue(response(403, undefined, { 'Api-Trace-Id': 'T2' }))
    const client = createApiClient({ baseUrl: 'https://api.test', getAccessToken: async () => 'tok', fetch })

    const error = await failure(client.request('api/me'))

    expect(error.message).toMatch(/not linked to a Solasta team member/)
    expect(error.traceId).toBe('T2')
  })

  it('reports 401 to the app', async () => {
    const onUnauthorized = jest.fn()
    const fetch = jest.fn().mockResolvedValue(response(401))
    const client = createApiClient({ baseUrl: 'https://api.test', getAccessToken: async () => 'old', fetch, onUnauthorized })

    await expect(client.request('api/me')).rejects.toMatchObject({ status: 401 })
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('marks an unreachable API as a network error', async () => {
    const fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    const client = createApiClient({ baseUrl: 'https://api.test', getAccessToken: async () => null, fetch })

    const error = await failure(client.request('api/me'))

    expect(error.isNetworkError).toBe(true)
  })

  it('hides server fault labels behind a plain message', async () => {
    const fetch = jest.fn().mockResolvedValue(response(500, { message: 'API-APPVLD-02000 General application validation error' }))
    const client = createApiClient({ baseUrl: 'https://api.test', getAccessToken: async () => null, fetch })

    const error = await failure(client.request('api/me'))

    expect(error.message).toBe('Solasta answered with an error (500).')
  })
})
