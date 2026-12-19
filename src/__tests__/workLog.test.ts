import { validateWorkLog, emptyWorkLogForm, loggableCrew, canEditWorkLog } from '../core/workLog'
import { makeJob, makeLog } from './fixtures'

const now = new Date(2026, 11, 19, 10, 0)

describe('validateWorkLog', () => {
  it('builds the body for my own day without a crewId', () => {
    const job = makeJob()
    const form = { ...emptyWorkLogForm(job, now), feetInstalled: '120', hours: '8', notes: '  front done ' }

    const result = validateWorkLog(form, job, [], now)

    expect(result.errors).toEqual({})
    expect(result.body).toEqual({ crewId: null, workDate: '2026-12-19', dayOutcome: 'Full', hours: 8, feetInstalled: 120, notes: 'front done' })
  })

  it('lets the crew lead log a helper by crewId', () => {
    const job = makeJob()
    const result = validateWorkLog({ ...emptyWorkLogForm(job, now), crewId: 2 }, job, [], now)
    expect(result.body?.crewId).toBe(2)
  })

  it('refuses a crewmate for someone who is not the lead', () => {
    const job = makeJob({ canLogForCrew: false, myCrewId: 2, myCrewRole: 'Helper' })
    expect(loggableCrew(job).map((c) => c.id)).toEqual([2])
    const result = validateWorkLog({ ...emptyWorkLogForm(job, now), crewId: 1, feetInstalled: '10' }, job, [], now)
    expect(result.errors.crewId).toBeDefined()
  })

  it('asks for feet when my pay is per foot, unless it was a no show', () => {
    const job = makeJob()
    expect(validateWorkLog(emptyWorkLogForm(job, now), job, [], now).errors.feetInstalled).toMatch(/per foot/)
    const noShow = validateWorkLog({ ...emptyWorkLogForm(job, now), dayOutcome: 'NoShow', feetInstalled: '50' }, job, [], now)
    expect(noShow.errors).toEqual({})
    expect(noShow.body).toMatchObject({ hours: null, feetInstalled: null })
  })

  it('asks for hours when my pay is hourly', () => {
    const job = makeJob()
    job.job.crew[0].agreementKind = 'InstallHourly'
    expect(validateWorkLog(emptyWorkLogForm(job, now), job, [], now).errors.hours).toBeDefined()
  })

  it('refuses a future day and a day already logged for the same person', () => {
    const job = makeJob()
    const base = { ...emptyWorkLogForm(job, now), feetInstalled: '10' }
    expect(validateWorkLog({ ...base, workDate: '2026-12-20' }, job, [], now).errors.workDate).toMatch(/future/)
    expect(validateWorkLog({ ...base, workDate: '2026-12-18' }, job, [makeLog()], now).errors.workDate).toMatch(/already logged/)
    // The helper's log on that day does not block mine.
    expect(validateWorkLog({ ...base, workDate: '2026-12-18' }, job, [makeLog({ crewId: 2 })], now).errors).toEqual({})
  })

  it('refuses hours out of range and text that is not a number', () => {
    const job = makeJob()
    const base = { ...emptyWorkLogForm(job, now), feetInstalled: '10' }
    expect(validateWorkLog({ ...base, hours: '25' }, job, [], now).errors.hours).toBeDefined()
    expect(validateWorkLog({ ...base, feetInstalled: 'abc' }, job, [], now).errors.feetInstalled).toBeDefined()
  })
})

it('only Submitted and Held days can be changed', () => {
  expect(canEditWorkLog(makeLog({ status: 'Submitted' }))).toBe(true)
  expect(canEditWorkLog(makeLog({ status: 'Held' }))).toBe(true)
  expect(canEditWorkLog(makeLog({ status: 'Approved' }))).toBe(false)
  expect(canEditWorkLog(makeLog({ status: 'Rejected' }))).toBe(false)
})
