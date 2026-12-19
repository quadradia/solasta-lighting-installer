import { router } from 'expo-router'
import { View } from 'react-native'
import type { MyJob } from '@/core/api/types'
import { formatAddress, formatDateTime, label } from '@/core/format'
import { AppText, Badge, Card } from '@/ui/components'
import { space } from '@/ui/theme'

export function JobCard({ item }: { item: MyJob }) {
  const { job, site } = item
  const address = formatAddress(site)
  return (
    <Card onPress={() => router.push({ pathname: '/jobs/[proxy]', params: { proxy: job.proxy } })}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
        <AppText bold style={{ flexShrink: 1 }}>
          {site.customerName || job.leadName || 'Customer'}
        </AppText>
        <Badge status={job.status} text={label(job.status)} />
      </View>
      <AppText muted size={14}>
        {[label(job.phase), job.scheduledStart ? formatDateTime(job.scheduledStart) : 'Not scheduled yet'].join(' · ')}
      </AppText>
      {address ? <AppText size={14}>{address}</AppText> : null}
      <AppText muted size={13}>
        You are {item.myCrewRole === 'Lead' ? 'the crew lead' : `a ${item.myCrewRole.toLowerCase()}`} on this job
      </AppText>
    </Card>
  )
}

/** Soonest first; unscheduled jobs last. */
export function sortJobs(jobs: MyJob[]): MyJob[] {
  return [...jobs].sort((a, b) => {
    const x = a.job.scheduledStart ?? '9999'
    const y = b.job.scheduledStart ?? '9999'
    return x < y ? -1 : x > y ? 1 : 0
  })
}
