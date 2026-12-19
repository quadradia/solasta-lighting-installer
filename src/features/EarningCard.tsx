import { View } from 'react-native'
import type { Earning } from '@/core/api/types'
import { formatDay, formatMoney, formatNumber, label } from '@/core/format'
import { AppText, Badge, Card } from '@/ui/components'
import { colors, space } from '@/ui/theme'

export function EarningCard({ earning }: { earning: Earning }) {
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
        <AppText bold style={{ color: earning.amount < 0 ? colors.danger : colors.text }}>
          {formatMoney(earning.amount)}
        </AppText>
        <Badge status={earning.status} />
      </View>
      <AppText size={14}>{earning.description || label(earning.kind)}</AppText>
      <AppText muted size={13}>
        {[
          earning.leadName,
          formatDay(earning.earnedDate),
          earning.basis && earning.basisUnit && earning.basisUnit !== 'Dollars' ? formatNumber(earning.basis, earning.basisUnit.toLowerCase()) : null,
          earning.status === 'Approved' && earning.payableAfter && !earning.isPayable ? `payable ${formatDay(earning.payableAfter)}` : null,
        ]
          .filter(Boolean)
          .join(' · ')}
      </AppText>
    </Card>
  )
}
