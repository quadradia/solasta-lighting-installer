import type { ApiClient } from './client'
import type {
  Earning,
  EarningFilter,
  JobFilter,
  MyJob,
  MyProfile,
  Payout,
  PayoutFilter,
  SaveWorkLog,
  WorkLog,
  WorkLogFilter,
} from './types'

/** The installer's own endpoints (MeController, policy TeamMember). */
export function meApi(client: ApiClient) {
  return {
    profile: (signal?: AbortSignal) => client.request<MyProfile>('api/me', { signal }),

    jobs: (filter: JobFilter = {}, signal?: AbortSignal) =>
      client.request<MyJob[]>('api/me/jobs', { query: { ...filter }, signal }),

    job: (proxy: string, signal?: AbortSignal) =>
      client.request<MyJob>(`api/me/jobs/${encodeURIComponent(proxy)}`, { signal }),

    logWorkDay: (jobProxy: string, body: SaveWorkLog) =>
      client.request<WorkLog>(`api/me/jobs/${encodeURIComponent(jobProxy)}/work-logs`, { method: 'POST', body }),

    updateWorkLog: (proxy: string, body: SaveWorkLog) =>
      client.request<WorkLog>(`api/me/work-logs/${encodeURIComponent(proxy)}`, { method: 'PUT', body }),

    workLogs: (filter: WorkLogFilter = {}, signal?: AbortSignal) =>
      client.request<WorkLog[]>('api/me/work-logs', { query: { ...filter }, signal }),

    earnings: (filter: EarningFilter = {}, signal?: AbortSignal) =>
      client.request<Earning[]>('api/me/earnings', { query: { ...filter }, signal }),

    payouts: (filter: PayoutFilter = {}, signal?: AbortSignal) =>
      client.request<Payout[]>('api/me/payouts', { query: { ...filter }, signal }),

    payout: (proxy: string, signal?: AbortSignal) =>
      client.request<Payout>(`api/me/payouts/${encodeURIComponent(proxy)}`, { signal }),
  }
}

export type MeApi = ReturnType<typeof meApi>
