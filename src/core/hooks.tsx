import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { OfflineQueue, QueuedWorkLog } from '../storage/offlineQueue'
import { ApiError } from './api/client'
import type { MeApi } from './api/me'
import type { EarningFilter, JobFilter, PayoutFilter, SaveWorkLog, WorkLog } from './api/types'

interface WorkContextValue {
  api: MeApi
  queue: OfflineQueue
}

const WorkContext = createContext<WorkContextValue | null>(null)

/** Gives the screens the api/me client and the offline work-log queue. */
export function WorkProvider({ api, queue, children }: WorkContextValue & { children: ReactNode }) {
  return <WorkContext.Provider value={{ api, queue }}>{children}</WorkContext.Provider>
}

export function useWork(): WorkContextValue {
  const value = useContext(WorkContext)
  if (!value) throw new Error('useWork must be used inside <WorkProvider>.')
  return value
}

export const queryKeys = {
  profile: ['me'] as const,
  jobs: (filter: JobFilter) => ['me', 'jobs', filter] as const,
  allJobs: ['me', 'jobs'] as const,
  job: (proxy: string) => ['me', 'job', proxy] as const,
  workLogs: ['me', 'work-logs'] as const,
  earnings: (filter: EarningFilter) => ['me', 'earnings', filter] as const,
  payouts: (filter: PayoutFilter) => ['me', 'payouts', filter] as const,
  payout: (proxy: string) => ['me', 'payout', proxy] as const,
}

export function useProfile() {
  const { api } = useWork()
  return useQuery({ queryKey: queryKeys.profile, queryFn: ({ signal }) => api.profile(signal) })
}

export function useMyJobs(filter: JobFilter) {
  const { api } = useWork()
  return useQuery({ queryKey: queryKeys.jobs(filter), queryFn: ({ signal }) => api.jobs(filter, signal) })
}

export function useMyJob(proxy: string) {
  const { api } = useWork()
  return useQuery({ queryKey: queryKeys.job(proxy), queryFn: ({ signal }) => api.job(proxy, signal), enabled: !!proxy })
}

export function useEarnings(filter: EarningFilter = {}) {
  const { api } = useWork()
  return useQuery({ queryKey: queryKeys.earnings(filter), queryFn: ({ signal }) => api.earnings(filter, signal) })
}

export function usePayouts(filter: PayoutFilter = {}) {
  const { api } = useWork()
  return useQuery({ queryKey: queryKeys.payouts(filter), queryFn: ({ signal }) => api.payouts(filter, signal) })
}

export function usePayout(proxy: string) {
  const { api } = useWork()
  return useQuery({ queryKey: queryKeys.payout(proxy), queryFn: ({ signal }) => api.payout(proxy, signal), enabled: !!proxy })
}

/** Outcome of logging a day: sent to the office, or kept on the phone until there is signal. */
export type LogWorkDayResult = { kind: 'sent'; log: WorkLog } | { kind: 'queued'; item: QueuedWorkLog }

/**
 * Logs a work day. Without signal the day is saved on the phone and sent later, so a day logged on a
 * roof is never lost; the API's own refusals (a day already logged, a missing field) come back as errors.
 */
export function useLogWorkDay(jobProxy: string) {
  const { api, queue } = useWork()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ body, label }: { body: SaveWorkLog; label: string }): Promise<LogWorkDayResult> => {
      try {
        return { kind: 'sent', log: await api.logWorkDay(jobProxy, body) }
      } catch (error) {
        if (error instanceof ApiError && error.isNetworkError) {
          return { kind: 'queued', item: await queue.enqueue(jobProxy, body, label) }
        }
        throw error
      }
    },
    onSuccess: () => invalidateWork(queryClient, jobProxy),
  })
}

export function useUpdateWorkLog(jobProxy: string) {
  const { api } = useWork()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ proxy, body }: { proxy: string; body: SaveWorkLog }) => api.updateWorkLog(proxy, body),
    onSuccess: () => invalidateWork(queryClient, jobProxy),
  })
}

function invalidateWork(queryClient: ReturnType<typeof useQueryClient>, jobProxy?: string) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.allJobs })
  void queryClient.invalidateQueries({ queryKey: queryKeys.workLogs })
  if (jobProxy) void queryClient.invalidateQueries({ queryKey: queryKeys.job(jobProxy) })
}

/** The days waiting on the phone, and a way to send them now. */
export function useOfflineQueue() {
  const { api, queue } = useWork()
  const queryClient = useQueryClient()
  const [items, setItems] = useState<QueuedWorkLog[]>([])

  useEffect(() => {
    let active = true
    void queue.list().then((list) => active && setItems(list))
    const unsubscribe = queue.subscribe(setItems)
    return () => {
      active = false
      unsubscribe()
    }
  }, [queue])

  const flush = useCallback(async () => {
    const result = await queue.flush((item) => api.logWorkDay(item.jobProxy, item.body))
    if (result.sent > 0) invalidateWork(queryClient)
    return result
  }, [api, queue, queryClient])

  return { items, flush, retry: queue.retry, discard: queue.discard }
}
