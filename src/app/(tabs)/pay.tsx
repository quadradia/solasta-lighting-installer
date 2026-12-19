import { router } from 'expo-router'
import { View } from 'react-native'
import { useEarnings, usePayouts, useProfile } from '@/core/hooks'
import { formatDay, formatMoney } from '@/core/format'
import { EarningCard } from '@/features/EarningCard'
import { AppText, Badge, Card, Empty, ErrorView, Loading, Row, Screen, SectionTitle } from '@/ui/components'
import { colors } from '@/ui/theme'

export default function PayScreen() {
  const profile = useProfile()
  const earnings = useEarnings()
  const payouts = usePayouts()
  const refresh = () => {
    void profile.refetch()
    void earnings.refetch()
    void payouts.refetch()
  }
  const summary = profile.data?.earnings
  const recent = [...(earnings.data ?? [])].sort((a, b) => (a.earnedDate < b.earnedDate ? 1 : -1)).slice(0, 30)

  return (
    <Screen onRefresh={refresh} refreshing={profile.isRefetching || earnings.isRefetching || payouts.isRefetching}>
      {profile.error ? <ErrorView error={profile.error} onRetry={refresh} /> : null}
      {summary ? (
        <Card>
          <AppText muted size={14}>
            Ready to be paid
          </AppText>
          <AppText bold size={32} style={{ color: colors.primary }}>
            {formatMoney(summary.payableNow)}
          </AppText>
          <Row label="Approved, paid later" value={formatMoney(summary.payableLater)} />
          <Row label="Waiting on the job or approval" value={formatMoney(summary.pending)} />
          <Row label="Paid so far" value={formatMoney(summary.paid)} />
        </Card>
      ) : profile.isPending ? (
        <Loading />
      ) : null}

      <SectionTitle>Payouts</SectionTitle>
      {payouts.error ? <ErrorView error={payouts.error} onRetry={() => void payouts.refetch()} /> : null}
      {payouts.data?.length === 0 ? <Empty text="No payouts yet." /> : null}
      {payouts.data?.map((payout) => (
        <Card key={payout.proxy} onPress={() => router.push({ pathname: '/payouts/[proxy]', params: { proxy: payout.proxy } })}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <AppText bold>{formatMoney(payout.total)}</AppText>
            <Badge status={payout.status} />
          </View>
          <AppText muted size={14}>
            {[payout.paidDate ? `Paid ${formatDay(payout.paidDate)}` : null, payout.method, `${payout.earningCount} items`].filter(Boolean).join(' · ')}
          </AppText>
        </Card>
      ))}

      <SectionTitle>Recent earnings</SectionTitle>
      {earnings.error ? <ErrorView error={earnings.error} onRetry={() => void earnings.refetch()} /> : null}
      {earnings.data?.length === 0 ? <Empty text="No earnings yet. Approved work days show up here." /> : null}
      {recent.map((earning) => (
        <EarningCard key={earning.proxy} earning={earning} />
      ))}
    </Screen>
  )
}
