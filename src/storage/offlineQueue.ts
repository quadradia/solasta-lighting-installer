import { ApiError } from '../core/api/client'
import type { SaveWorkLog } from '../core/api/types'
import type { KeyValueStore } from './keyValueStore'

/** A work day saved on the phone because it could not be sent yet. */
export interface QueuedWorkLog {
  id: string
  jobProxy: string
  body: SaveWorkLog
  /** For the list on screen, e.g. "Smith residence, Sat, Dec 19 (Juan)". */
  label: string
  queuedAt: string
  /** Waiting: sent on the next try. Failed: the API refused it; the person must fix or discard it. */
  state: 'waiting' | 'failed'
  error?: string
}

export interface FlushResult {
  sent: number
  failed: number
  waiting: number
}

type Sender = (item: QueuedWorkLog) => Promise<unknown>
type Listener = (items: QueuedWorkLog[]) => void

const STORAGE_KEY = 'work-log-queue'

/**
 * Work days logged without signal. They stay on the phone, in order, until the API takes them.
 * A network failure or a 401 keeps the day waiting (try again later or after signing in); any other
 * refusal marks it failed with the API's reason so the person can fix it.
 */
export function createOfflineQueue(store: KeyValueStore, makeId: () => string = defaultId) {
  const listeners = new Set<Listener>()
  let flushing: Promise<FlushResult> | null = null

  async function read(): Promise<QueuedWorkLog[]> {
    const raw = await store.get(STORAGE_KEY)
    if (!raw) return []
    try {
      return JSON.parse(raw) as QueuedWorkLog[]
    } catch {
      return []
    }
  }

  async function write(items: QueuedWorkLog[]) {
    if (items.length === 0) await store.remove(STORAGE_KEY)
    else await store.set(STORAGE_KEY, JSON.stringify(items))
    listeners.forEach((listener) => listener(items))
  }

  async function update(change: (items: QueuedWorkLog[]) => QueuedWorkLog[]) {
    await write(change(await read()))
  }

  async function enqueue(jobProxy: string, body: SaveWorkLog, label: string, now: Date = new Date()) {
    const item: QueuedWorkLog = { id: makeId(), jobProxy, body, label, queuedAt: now.toISOString(), state: 'waiting' }
    await update((items) => [...items, item])
    return item
  }

  async function flushOnce(send: Sender): Promise<FlushResult> {
    const result: FlushResult = { sent: 0, failed: 0, waiting: 0 }
    for (const item of await read()) {
      if (item.state !== 'waiting') continue
      try {
        await send(item)
        await update((items) => items.filter((i) => i.id !== item.id))
        result.sent++
      } catch (error) {
        const apiError = error instanceof ApiError ? error : null
        if (!apiError || apiError.isNetworkError || apiError.status === 401) {
          // Still offline or signed out: keep this and everything after it for the next try.
          result.waiting = (await read()).filter((i) => i.state === 'waiting').length
          return result
        }
        const message = apiError.details.join(' ')
        await update((items) => items.map((i) => (i.id === item.id ? { ...i, state: 'failed', error: message } : i)))
        result.failed++
      }
    }
    return result
  }

  return {
    list: read,
    enqueue,
    /** Sends every waiting day in order. Calls made while one is running share it. */
    flush(send: Sender): Promise<FlushResult> {
      if (!flushing) flushing = flushOnce(send).finally(() => (flushing = null))
      return flushing
    },
    /** Puts a failed day back to waiting, optionally with a corrected body. */
    retry: (id: string, body?: SaveWorkLog) =>
      update((items) => items.map((i) => (i.id === id ? { ...i, body: body ?? i.body, state: 'waiting', error: undefined } : i))),
    discard: (id: string) => update((items) => items.filter((i) => i.id !== id)),
    subscribe(listener: Listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export type OfflineQueue = ReturnType<typeof createOfflineQueue>

function defaultId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
