import { ApiError } from '../core/api/client'
import { createMemoryStore } from '../storage/keyValueStore'
import { createOfflineQueue } from '../storage/offlineQueue'

function makeQueue() {
  let n = 0
  return createOfflineQueue(createMemoryStore(), () => `q${++n}`)
}

describe('offline work-day queue', () => {
  it('sends waiting days in order and removes them', async () => {
    const queue = makeQueue()
    await queue.enqueue('WKJB:1', { workDate: '2026-12-18' }, 'a')
    await queue.enqueue('WKJB:1', { workDate: '2026-12-19' }, 'b')
    const sent: string[] = []

    const result = await queue.flush(async (item) => sent.push(item.body.workDate!))

    expect(sent).toEqual(['2026-12-18', '2026-12-19'])
    expect(result).toEqual({ sent: 2, failed: 0, waiting: 0 })
    expect(await queue.list()).toEqual([])
  })

  it('keeps everything when there is still no signal', async () => {
    const queue = makeQueue()
    await queue.enqueue('WKJB:1', {}, 'a')
    await queue.enqueue('WKJB:1', {}, 'b')

    const result = await queue.flush(async () => {
      throw new ApiError(0, 'offline')
    })

    expect(result.waiting).toBe(2)
    expect((await queue.list()).map((i) => i.state)).toEqual(['waiting', 'waiting'])
  })

  it('keeps a day waiting on 401 so it is sent after signing in again', async () => {
    const queue = makeQueue()
    await queue.enqueue('WKJB:1', {}, 'a')
    await queue.flush(async () => {
      throw new ApiError(401, 'expired')
    })
    expect((await queue.list())[0].state).toBe('waiting')
  })

  it('marks a refused day failed with the reason and goes on with the rest', async () => {
    const queue = makeQueue()
    await queue.enqueue('WKJB:1', { workDate: 'bad' }, 'a')
    await queue.enqueue('WKJB:1', { workDate: '2026-12-19' }, 'b')

    const result = await queue.flush(async (item) => {
      if (item.body.workDate === 'bad') throw new ApiError(400, 'Invalid', { workDate: ['This day is already logged.'] })
    })

    expect(result).toEqual({ sent: 1, failed: 1, waiting: 0 })
    const [failed] = await queue.list()
    expect(failed).toMatchObject({ id: 'q1', state: 'failed', error: 'This day is already logged.' })
  })

  it('retries a fixed day and discards one', async () => {
    const queue = makeQueue()
    await queue.enqueue('WKJB:1', {}, 'a')
    await queue.flush(async () => {
      throw new ApiError(400, 'no')
    })
    await queue.retry('q1', { workDate: '2026-12-17' })
    expect((await queue.list())[0]).toMatchObject({ state: 'waiting', body: { workDate: '2026-12-17' } })
    await queue.discard('q1')
    expect(await queue.list()).toEqual([])
  })

  it('shares one flush between overlapping calls and tells listeners', async () => {
    const queue = makeQueue()
    const seen: number[] = []
    queue.subscribe((items) => seen.push(items.length))
    await queue.enqueue('WKJB:1', {}, 'a')
    const send = jest.fn().mockResolvedValue(undefined)

    await Promise.all([queue.flush(send), queue.flush(send)])

    expect(send).toHaveBeenCalledTimes(1)
    expect(seen).toEqual([1, 0])
  })
})
