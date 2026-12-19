import NetInfo from '@react-native-community/netinfo'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DarkTheme, Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useMemo, type ReactNode } from 'react'
import { AppState } from 'react-native'
import { AuthProvider, useAuth } from '@/auth/AuthProvider'
import { config } from '@/config'
import { ApiError, createApiClient } from '@/core/api/client'
import { meApi } from '@/core/api/me'
import { useOfflineQueue, WorkProvider } from '@/core/hooks'
import { createDeviceStore } from '@/storage/deviceStore'
import { createOfflineQueue } from '@/storage/offlineQueue'
import { Loading } from '@/ui/components'
import { colors } from '@/ui/theme'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Retry blips and server faults, not 4xx answers that will not change.
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})

const queue = createOfflineQueue(createDeviceStore('queue'))

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.background, card: colors.card, text: colors.text, border: colors.border, primary: colors.primary },
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={theme}>
          <StatusBar style="light" />
          <Routes />
        </ThemeProvider>
      </QueryClientProvider>
    </AuthProvider>
  )
}

function Routes() {
  const auth = useAuth()
  const api = useMemo(
    () =>
      meApi(
        createApiClient({
          baseUrl: config.apiBaseUrl,
          getAccessToken: auth.getAccessToken,
        }),
      ),
    [auth.getAccessToken],
  )

  if (auth.status === 'loading') return <Loading text="Starting…" />
  const signedIn = auth.status === 'signedIn'

  return (
    <WorkProvider api={api} queue={queue}>
      {signedIn ? <SendWaitingDays /> : null}
      <Stack screenOptions={{ headerStyle: { backgroundColor: colors.card }, headerTintColor: colors.text }}>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="jobs/[proxy]/index" options={{ title: 'Job' }} />
          <Stack.Screen name="jobs/[proxy]/log" options={{ title: 'Log a day', presentation: 'modal' }} />
          <Stack.Screen name="payouts/[proxy]" options={{ title: 'Payout' }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Screen name="callback" options={{ headerShown: false }} />
      </Stack>
    </WorkProvider>
  )
}

/** Sends days logged without signal when the phone is back online, the app comes back, or every minute. */
function SendWaitingDays(): ReactNode {
  const { flush } = useOfflineQueue()
  useEffect(() => {
    const send = () => void flush().catch(() => undefined)
    send()
    const unsubscribeNet = NetInfo.addEventListener((state) => state.isConnected && send())
    const appState = AppState.addEventListener('change', (state) => state === 'active' && send())
    const timer = setInterval(send, 60_000)
    return () => {
      unsubscribeNet()
      appState.remove()
      clearInterval(timer)
    }
  }, [flush])
  return null
}
