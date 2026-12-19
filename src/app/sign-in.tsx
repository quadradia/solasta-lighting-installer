import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuth } from '@/auth/AuthProvider'
import { AppText, Button } from '@/ui/components'
import { colors, space } from '@/ui/theme'

export default function SignInScreen() {
  const auth = useAuth()
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>()
  const [busy, setBusy] = useState(false)

  async function signIn() {
    setBusy(true)
    try {
      await auth.signIn(returnTo)
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.box}>
        <AppText bold size={28} style={{ color: colors.primary }}>
          Solasta Installer
        </AppText>
        <AppText muted>Your jobs, work days and pay.</AppText>
        {auth.error ? <AppText style={{ color: colors.danger }}>{auth.error}</AppText> : null}
        <Button title="Sign in" onPress={() => void signIn()} busy={busy} />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: space.xl },
  box: { gap: space.lg, width: '100%', maxWidth: 420, alignSelf: 'center' },
})
