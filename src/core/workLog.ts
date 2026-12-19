import type { AgreementKind, DayOutcome, MyJob, SaveWorkLog, WorkLog } from './api/types'
import { today } from './format'

export interface WorkLogForm {
  /** The crew row being logged: your own, or (crew Lead only) a crewmate's. */
  crewId: number
  workDate: string
  dayOutcome: DayOutcome
  hours: string
  feetInstalled: string
  notes: string
}

/** Who the person may log a day for on this job: themself, plus the rest of the crew when they lead it. */
export function loggableCrew(job: MyJob) {
  return job.job.crew.filter((crew) => crew.id === job.myCrewId || job.canLogForCrew)
}

/** The pay kind of a crew row, when the app can see it (only your own terms are shown). */
export function agreementKindOf(job: MyJob, crewId: number): AgreementKind | null {
  return job.job.crew.find((crew) => crew.id === crewId)?.agreementKind ?? null
}

export function emptyWorkLogForm(job: MyJob, now: Date = new Date()): WorkLogForm {
  return { crewId: job.myCrewId, workDate: today(now), dayOutcome: 'Full', hours: '', feetInstalled: '', notes: '' }
}

function parseNumber(text: string): number | null | 'invalid' {
  const trimmed = text.trim()
  if (!trimmed) return null
  const value = Number(trimmed)
  return Number.isFinite(value) ? value : 'invalid'
}

export interface WorkLogValidation {
  errors: Partial<Record<keyof WorkLogForm, string>>
  body?: SaveWorkLog
}

/**
 * Checks a work day before it is sent (the API checks again) and builds the request body.
 * `existing` is the job's logged days, to catch a second log for the same person and day.
 */
export function validateWorkLog(
  form: WorkLogForm,
  job: MyJob,
  existing: WorkLog[] = [],
  now: Date = new Date(),
): WorkLogValidation {
  const errors: WorkLogValidation['errors'] = {}
  const kind = agreementKindOf(job, form.crewId)
  const noShow = form.dayOutcome === 'NoShow'

  if (!loggableCrew(job).some((crew) => crew.id === form.crewId)) {
    errors.crewId = 'You can only log your own days on this job.'
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.workDate)) errors.workDate = 'Pick the day you worked.'
  else if (form.workDate > today(now)) errors.workDate = 'You can not log a day in the future.'
  else if (existing.some((log) => log.crewId === form.crewId && log.workDate.slice(0, 10) === form.workDate)) {
    errors.workDate = 'This day is already logged. Open it from the list to change it.'
  }

  const hours = parseNumber(form.hours)
  if (hours === 'invalid' || (typeof hours === 'number' && (hours <= 0 || hours > 24))) {
    errors.hours = 'Hours must be more than 0 and at most 24.'
  } else if (!noShow && hours === null && kind === 'InstallHourly') {
    errors.hours = 'Enter the hours you worked.'
  }

  const feet = parseNumber(form.feetInstalled)
  if (feet === 'invalid' || (typeof feet === 'number' && feet < 0)) {
    errors.feetInstalled = 'Feet must be a number, 0 or more.'
  } else if (!noShow && feet === null && kind === 'InstallPerFoot') {
    errors.feetInstalled = 'Enter the feet installed today; your pay is per foot.'
  }

  if (Object.keys(errors).length > 0) return { errors }
  return {
    errors,
    body: {
      crewId: form.crewId === job.myCrewId ? null : form.crewId,
      workDate: form.workDate,
      dayOutcome: form.dayOutcome,
      hours: noShow ? null : (hours as number | null),
      feetInstalled: noShow ? null : (feet as number | null),
      notes: form.notes.trim() || null,
    },
  }
}

/** A logged day that the person can still change (the office has not approved or rejected it). */
export function canEditWorkLog(log: WorkLog): boolean {
  return log.status === 'Submitted' || log.status === 'Held'
}
