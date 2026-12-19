import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ApiError } from '@/core/api/client'
import type { DayOutcome, MyJob, WorkLog } from '@/core/api/types'
import { addDays, formatDay, label, today } from '@/core/format'
import { useLogWorkDay, useMyJob, useUpdateWorkLog } from '@/core/hooks'
import { agreementKindOf, emptyWorkLogForm, loggableCrew, validateWorkLog, type WorkLogForm } from '@/core/workLog'
import { AppText, Button, Card, Choice, ErrorView, Field, Loading, Screen } from '@/ui/components'
import { colors } from '@/ui/theme'

export default function LogDayScreen() {
  const { proxy, log: logProxy } = useLocalSearchParams<{ proxy: string; log?: string }>()
  const query = useMyJob(proxy)

  if (query.isPending) return <Loading />
  if (query.error) {
    return (
      <Screen>
        <ErrorView error={query.error} onRetry={() => void query.refetch()} />
      </Screen>
    )
  }
  const editing = logProxy ? query.data.workLogs?.find((log) => log.proxy === logProxy) : undefined
  if (logProxy && !editing) {
    return (
      <Screen>
        <ErrorView error={new Error('That work day is no longer on this job.')} />
      </Screen>
    )
  }
  return <LogDayForm job={query.data} editing={editing} />
}

function formFromLog(log: WorkLog): WorkLogForm {
  return {
    crewId: log.crewId,
    workDate: log.workDate.slice(0, 10),
    dayOutcome: log.dayOutcome,
    hours: log.hours?.toString() ?? '',
    feetInstalled: log.feetInstalled?.toString() ?? '',
    notes: log.notes ?? '',
  }
}

function LogDayForm({ job, editing }: { job: MyJob; editing?: WorkLog }) {
  const [form, setForm] = useState<WorkLogForm>(() => (editing ? formFromLog(editing) : emptyWorkLogForm(job)))
  const [errors, setErrors] = useState<Partial<Record<keyof WorkLogForm, string>>>({})
  const [notice, setNotice] = useState<string | null>(null)
  const create = useLogWorkDay(job.job.proxy)
  const update = useUpdateWorkLog(job.job.proxy)
  const mutation = editing ? update : create
  const crew = loggableCrew(job)
  const kind = agreementKindOf(job, form.crewId)
  const noShow = form.dayOutcome === 'NoShow'
  const set = <K extends keyof WorkLogForm>(key: K, value: WorkLogForm[K]) => setForm((f) => ({ ...f, [key]: value }))

  async function submit() {
    const others = (job.workLogs ?? []).filter((log) => log.proxy !== editing?.proxy)
    const result = validateWorkLog(form, job, others)
    setErrors(result.errors)
    if (!result.body) return
    try {
      if (editing) {
        await update.mutateAsync({ proxy: editing.proxy, body: { ...result.body, crewId: undefined, version: editing.version } })
        router.back()
        return
      }
      const person = crew.find((c) => c.id === form.crewId)?.teamMemberName
      const outcome = await create.mutateAsync({
        body: result.body,
        label: `${job.site.customerName || job.job.leadName || 'Job'}, ${formatDay(form.workDate)}${person ? ` (${person})` : ''}`,
      })
      if (outcome.kind === 'queued') {
        setNotice('No signal right now. This day is saved on your phone and will be sent automatically.')
        return
      }
      router.back()
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors((current) => ({ ...current, ...fieldErrors(error) }))
      }
    }
  }

  if (notice) {
    return (
      <Screen>
        <Card style={{ borderColor: colors.warning }}>
          <AppText>{notice}</AppText>
        </Card>
        <Button title="Done" onPress={() => router.back()} />
      </Screen>
    )
  }

  return (
    <Screen>
      {crew.length > 1 && !editing ? (
        <>
          <AppText bold size={14}>
            Who worked
          </AppText>
          <Choice<number>
            value={form.crewId}
            onChange={(value) => set('crewId', value)}
            options={crew.map((c) => ({ value: c.id, label: c.id === job.myCrewId ? 'Me' : c.teamMemberName }))}
          />
          {errors.crewId ? <AppText style={{ color: colors.danger }}>{errors.crewId}</AppText> : null}
        </>
      ) : null}

      <AppText bold size={14}>
        Day
      </AppText>
      <Choice<string>
        value={form.workDate}
        onChange={(value) => set('workDate', value)}
        options={[
          { value: today(), label: 'Today' },
          { value: addDays(today(), -1), label: 'Yesterday' },
        ]}
      />
      <Field
        label="Or type the date"
        value={form.workDate}
        onChangeText={(text) => set('workDate', text)}
        placeholder="YYYY-MM-DD"
        autoCapitalize="none"
        error={errors.workDate}
        hint={/^\d{4}-\d{2}-\d{2}$/.test(form.workDate) ? formatDay(form.workDate) : undefined}
      />

      <AppText bold size={14}>
        How did the day go
      </AppText>
      <Choice<DayOutcome>
        value={form.dayOutcome}
        onChange={(value) => set('dayOutcome', value)}
        options={(['Full', 'Partial', 'NoShow'] as DayOutcome[]).map((value) => ({
          value,
          label: value === 'Full' ? 'Full day' : value === 'Partial' ? 'Partial day' : label(value),
        }))}
      />

      {!noShow ? (
        <>
          <Field
            label={kind === 'InstallHourly' ? 'Hours worked' : 'Hours worked (optional)'}
            value={form.hours}
            onChangeText={(text) => set('hours', text)}
            keyboardType="decimal-pad"
            inputMode="decimal"
            error={errors.hours}
          />
          <Field
            label={kind === 'InstallPerFoot' ? 'Feet installed' : 'Feet installed (optional)'}
            value={form.feetInstalled}
            onChangeText={(text) => set('feetInstalled', text)}
            keyboardType="decimal-pad"
            inputMode="decimal"
            error={errors.feetInstalled}
          />
        </>
      ) : null}
      <Field label="Notes (optional)" value={form.notes} onChangeText={(text) => set('notes', text)} multiline error={errors.notes} />

      {mutation.error && !(mutation.error instanceof ApiError && Object.keys(fieldErrors(mutation.error)).length) ? (
        <ErrorView error={mutation.error} />
      ) : null}
      <Button title={editing ? 'Save changes' : 'Send to the office'} onPress={() => void submit()} busy={mutation.isPending} />
    </Screen>
  )
}

/** Maps the API's field errors (camelCase or PascalCase keys) onto the form's fields. */
function fieldErrors(error: ApiError): Partial<Record<keyof WorkLogForm, string>> {
  const fields: (keyof WorkLogForm)[] = ['crewId', 'workDate', 'dayOutcome', 'hours', 'feetInstalled', 'notes']
  const result: Partial<Record<keyof WorkLogForm, string>> = {}
  for (const [key, messages] of Object.entries(error.validationErrors)) {
    const field = fields.find((f) => f.toLowerCase() === key.toLowerCase())
    if (field) result[field] = messages.join(' ')
  }
  return result
}
