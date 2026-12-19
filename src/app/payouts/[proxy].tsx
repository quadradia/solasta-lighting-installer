import { useLocalSearchParams } from 'expo-router'
import { usePayout } from '@/core/hooks'
import { formatDay, formatMoney } from '@/core/format'
import { EarningCard } from '@/features/EarningCard'
import { AppText, Badge, Card, ErrorView, Loading, Row, Screen, SectionTitle } from '@/ui/components'

export default function PayoutScreen() {
  const { proxy } = useLocalSearchParams<{ proxy: string }>()
  const query = usePayout(proxy)
  if (query.isPending) return <Loading />
  if (query.error) {
    return (
      <Screen>
        <ErrorView error={query.error} onRetry={() => void query.refetch()} />
      </Screen>
    )
  }
  const payout = query.data
  return (
    <Screen onRefresh={() => void query.refetch()} refreshing={query.isRefetching}>
      <Card>
        <AppText bold size={28}>
          {formatMoney(payout.total)}
        </AppText>
        <Row label="Status" value={<Badge status={payout.status} />} />
        <Row label="Method" value={payout.method} />
        {payout.reference ? <Row label="Reference" value={payout.reference} /> : null}
        {payout.paidDate ? <Row label="Paid on" value={formatDay(payout.paidDate)} /> : null}
        {payout.periodStart || payout.periodEnd ? (
          <Row label="Period" value={`${formatDay(payout.periodStart)} – ${formatDay(payout.periodEnd)}`} />
        ) : null}
        {payout.notes ? <AppText size={14}>{payout.notes}</AppText> : null}
      </Card>
      <SectionTitle>What it pays</SectionTitle>
      {(payout.earnings ?? []).map((earning) => (
        <EarningCard key={earning.proxy} earning={earning} />
      ))}
    </Screen>
  )
}
