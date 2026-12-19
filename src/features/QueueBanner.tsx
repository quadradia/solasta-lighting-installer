import { router } from 'expo-router'
import { useOfflineQueue } from '@/core/hooks'
import { AppText, Card } from '@/ui/components'
import { colors } from '@/ui/theme'

/** Shows how many work days are still on the phone, waiting for signal or needing a fix. */
export function QueueBanner() {
  const { items } = useOfflineQueue()
  if (items.length === 0) return null
  const failed = items.filter((item) => item.state === 'failed').length
  const waiting = items.length - failed
  return (
    <Card style={{ borderColor: failed ? colors.danger : colors.warning }} onPress={() => router.push('/me')}>
      {waiting > 0 ? (
        <AppText>
          {waiting === 1 ? '1 work day is' : `${waiting} work days are`} saved on this phone and will be sent when you have signal.
        </AppText>
      ) : null}
      {failed > 0 ? (
        <AppText style={{ color: colors.danger }}>
          {failed === 1 ? '1 work day was' : `${failed} work days were`} not accepted. Tap to see why.
        </AppText>
      ) : null}
    </Card>
  )
}
