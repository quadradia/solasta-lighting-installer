import { router, useLocalSearchParams } from 'expo-router'
import { Linking, View } from 'react-native'
import { useMyJob } from '@/core/hooks'
import type { WorkLog } from '@/core/api/types'
import { formatAddress, formatDateTime, formatDay, formatMoney, formatNumber, formatPhone, label, mapsUrl, telUrl } from '@/core/format'
import { canEditWorkLog } from '@/core/workLog'
import { QueueBanner } from '@/features/QueueBanner'
import { AppText, Badge, Button, Card, Empty, ErrorView, Loading, Row, Screen, SectionTitle } from '@/ui/components'
import { colors, space } from '@/ui/theme'

export default function JobScreen() {
  const { proxy } = useLocalSearchParams<{ proxy: string }>()
  const query = useMyJob(proxy)

  if (query.isPending) return <Loading />
  if (query.error) {
    return (
      <Screen>
        <ErrorView error={query.error} onRetry={() => void query.refetch()} />
      </Screen>
    )
  }

  const { job, site } = query.data
  const me = job.crew.find((crew) => crew.id === query.data.myCrewId)
  const address = formatAddress(site)
  const maps = mapsUrl(site)
  const tel = telUrl(site.phone)
  const logs = [...(query.data.workLogs ?? [])].sort((a, b) => (a.workDate < b.workDate ? 1 : -1))
  const canLog = job.status !== 'Canceled'

  return (
    <Screen onRefresh={() => void query.refetch()} refreshing={query.isRefetching}>
      <QueueBanner />
      <Card>
        <AppText bold size={20}>
          {site.customerName || job.leadName || 'Customer'}
        </AppText>
        {address ? <AppText>{address}</AppText> : <AppText muted>No address on file.</AppText>}
        {site.phone ? <AppText muted>{formatPhone(site.phone)}</AppText> : null}
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {maps ? (
            <View style={{ flex: 1 }}>
              <Button title="Directions" variant="secondary" onPress={() => void Linking.openURL(maps)} />
            </View>
          ) : null}
          {tel ? (
            <View style={{ flex: 1 }}>
              <Button title="Call" variant="secondary" onPress={() => void Linking.openURL(tel)} />
            </View>
          ) : null}
        </View>
        {site.isNewConstruction ? (
          <AppText muted size={14}>
            New construction
            {[site.builderName, site.subdivision, site.lotNumber && `Lot ${site.lotNumber}`].filter(Boolean).map((part) => ` · ${part}`).join('')}
          </AppText>
        ) : null}
      </Card>

      <SectionTitle>Job</SectionTitle>
      <Card>
        <Row label="Status" value={<Badge status={job.status} text={label(job.status)} />} />
        <Row label="Phase" value={label(job.phase)} />
        <Row label="Starts" value={job.scheduledStart ? formatDateTime(job.scheduledStart) : 'Not scheduled'} />
        {job.plannedDays ? <Row label="Planned days" value={formatNumber(job.plannedDays)} /> : null}
        {job.plannedFeet ? <Row label="Planned feet" value={formatNumber(job.plannedFeet, 'ft')} /> : null}
        {job.installedFeet ? <Row label="Installed feet" value={formatNumber(job.installedFeet, 'ft')} /> : null}
        {job.crewNotes ? (
          <View style={{ gap: space.xs }}>
            <AppText muted size={14}>
              Notes
            </AppText>
            <AppText size={14}>{job.crewNotes}</AppText>
          </View>
        ) : null}
      </Card>

      <SectionTitle>Crew</SectionTitle>
      <Card>
        {job.crew.map((crew) => (
          <Row key={crew.id} label={crew.teamMemberName + (crew.id === query.data.myCrewId ? ' (you)' : '')} value={label(crew.crewRole)} />
        ))}
        {me?.agreementKind ? (
          <AppText muted size={13}>
            Your pay on this job: {label(me.agreementKind)}
            {me.agreementKind === 'InstallPerJob' && me.jobAmount
              ? `, ${formatMoney(me.jobAmount * (me.splitPercent ?? 1))} for the job`
              : me.rate
                ? `, ${formatMoney(me.rate)}${me.agreementKind === 'InstallPerFoot' ? ' per foot' : me.agreementKind === 'InstallHourly' ? ' per hour' : ''}`
                : ''}
            {me.splitPercent && me.agreementKind === 'InstallPerFoot' ? ` (your share ${formatNumber(me.splitPercent * 100)}%)` : ''}
          </AppText>
        ) : null}
      </Card>

      <SectionTitle>Work days</SectionTitle>
      {canLog ? (
        <Button title="Log a day" onPress={() => router.push({ pathname: '/jobs/[proxy]/log', params: { proxy: job.proxy } })} />
      ) : null}
      {logs.length === 0 ? <Empty text="No days logged yet." /> : null}
      {logs.map((log) => (
        <WorkLogCard key={log.proxy} log={log} jobProxy={job.proxy} showName={query.data.canLogForCrew} />
      ))}
    </Screen>
  )
}

function WorkLogCard({ log, jobProxy, showName }: { log: WorkLog; jobProxy: string; showName: boolean }) {
  const editable = canEditWorkLog(log)
  const open = () => router.push({ pathname: '/jobs/[proxy]/log', params: { proxy: jobProxy, log: log.proxy } })
  return (
    <Card onPress={editable ? open : undefined}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppText bold>{formatDay(log.workDate)}</AppText>
        <Badge status={log.status} />
      </View>
      {showName ? <AppText size={14}>{log.teamMemberName}</AppText> : null}
      <AppText muted size={14}>
        {[label(log.dayOutcome), log.hours ? formatNumber(log.hours, 'h') : null, log.feetInstalled ? formatNumber(log.feetInstalled, 'ft') : null]
          .filter(Boolean)
          .join(' · ')}
      </AppText>
      {log.notes ? <AppText size={14}>{log.notes}</AppText> : null}
      {log.reviewNotes ? (
        <AppText size={14} style={{ color: log.status === 'Approved' ? colors.textMuted : colors.warning }}>
          Office: {log.reviewNotes}
        </AppText>
      ) : null}
      {editable ? (
        <AppText size={13} muted>
          Tap to change
        </AppText>
      ) : null}
    </Card>
  )
}
