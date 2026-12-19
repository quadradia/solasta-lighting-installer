import { useState } from 'react'
import { useMyJobs } from '@/core/hooks'
import { JobCard, sortJobs } from '@/features/JobCard'
import { QueueBanner } from '@/features/QueueBanner'
import { Choice, Empty, ErrorView, Loading, Screen } from '@/ui/components'

type View = 'Open' | 'Completed'

export default function JobsScreen() {
  const [view, setView] = useState<View>('Open')
  const jobs = useMyJobs({ status: view })
  const list = view === 'Open' ? sortJobs(jobs.data ?? []) : sortJobs(jobs.data ?? []).reverse()

  return (
    <Screen onRefresh={() => void jobs.refetch()} refreshing={jobs.isRefetching}>
      <QueueBanner />
      <Choice<View>
        value={view}
        onChange={setView}
        options={[
          { value: 'Open', label: 'Upcoming' },
          { value: 'Completed', label: 'Done' },
        ]}
      />
      {jobs.isPending ? <Loading /> : null}
      {jobs.error ? <ErrorView error={jobs.error} onRetry={() => void jobs.refetch()} /> : null}
      {jobs.data && list.length === 0 ? (
        <Empty text={view === 'Open' ? 'No jobs assigned to you right now.' : 'No finished jobs yet.'} />
      ) : null}
      {list.map((item) => (
        <JobCard key={item.job.proxy} item={item} />
      ))}
    </Screen>
  )
}
