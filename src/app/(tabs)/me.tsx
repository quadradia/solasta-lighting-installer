import { useState } from 'react'
import { View } from 'react-native'
import { useAuth } from '@/auth/AuthProvider'
import { useOfflineQueue, useProfile } from '@/core/hooks'
import { formatDay, formatMoney, formatNumber, formatPhone, label } from '@/core/format'
import { AppText, Button, Card, ErrorView, Loading, Row, Screen, SectionTitle } from '@/ui/components'
import { colors, space } from '@/ui/theme'

export default function MeScreen() {
  const auth = useAuth()
  const profile = useProfile()
  const queue = useOfflineQueue()
  const [sending, setSending] = useState(false)
  const me = profile.data
  const roles = me
    ? [me.isCrewLead && 'Crew lead', me.isInstaller && 'Installer', me.isHelper && 'Helper', me.isSalesRep && 'Sales rep'].filter(Boolean).join(', ')
    : ''

  async function sendNow() {
    setSending(true)
    try {
      await queue.flush()
    } finally {
      setSending(false)
    }
  }

  return (
    <Screen onRefresh={() => void profile.refetch()} refreshing={profile.isRefetching}>
      {profile.isPending ? <Loading /> : null}
      {profile.error ? <ErrorView error={profile.error} onRetry={() => void profile.refetch()} /> : null}
      {me ? (
        <Card>
          <AppText bold size={20}>
            {me.firstName} {me.lastName}
          </AppText>
          <AppText muted>{[me.workerType, me.companyName, roles].filter(Boolean).join(' · ')}</AppText>
          {me.phoneMobile ? <Row label="Phone" value={formatPhone(me.phoneMobile)} /> : null}
          {me.email ? <Row label="Email" value={me.email} /> : null}
        </Card>
      ) : null}

      {queue.items.length > 0 ? (
        <>
          <SectionTitle>Saved on this phone</SectionTitle>
          {queue.items.map((item) => (
            <Card key={item.id} style={item.state === 'failed' ? { borderColor: colors.danger } : undefined}>
              <AppText>{item.label}</AppText>
              {item.state === 'failed' ? (
                <>
                  <AppText size={14} style={{ color: colors.danger }}>
                    Not accepted: {item.error}
                  </AppText>
                  <View style={{ flexDirection: 'row', gap: space.sm }}>
                    <View style={{ flex: 1 }}>
                      <Button title="Try again" variant="secondary" onPress={() => void queue.retry(item.id).then(sendNow)} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button title="Discard" variant="danger" onPress={() => void queue.discard(item.id)} />
                    </View>
                  </View>
                </>
              ) : (
                <AppText muted size={14}>
                  Waiting for signal
                </AppText>
              )}
            </Card>
          ))}
          <Button title="Send now" variant="secondary" busy={sending} onPress={() => void sendNow()} />
        </>
      ) : null}

      {me && me.agreements.length > 0 ? (
        <>
          <SectionTitle>My agreements</SectionTitle>
          {me.agreements.map((agreement) => (
            <Card key={agreement.proxy}>
              <AppText bold>{agreement.title}</AppText>
              <AppText muted size={14}>
                {[
                  label(agreement.agreementKind),
                  agreement.rate !== null && agreement.rate !== undefined
                    ? agreement.agreementKind === 'SalesCommission'
                      ? `${formatNumber(agreement.rate * 100)}%`
                      : formatMoney(agreement.rate)
                    : null,
                  label(agreement.paySchedule),
                  agreement.isDefault ? 'Default' : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </AppText>
              <AppText muted size={13}>
                From {formatDay(agreement.effectiveFrom)}
                {agreement.effectiveTo ? ` to ${formatDay(agreement.effectiveTo)}` : ''}
              </AppText>
            </Card>
          ))}
        </>
      ) : null}

      <SectionTitle>Account</SectionTitle>
      <Card>
        <AppText muted size={14}>
          Signed in as {auth.user?.name || auth.user?.email || 'you'}
        </AppText>
        <Button title="Sign out" variant="secondary" onPress={() => void auth.signOut()} />
      </Card>
    </Screen>
  )
}
