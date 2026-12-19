import { router } from 'expo-router'
import { useEffect, useRef } from 'react'
import { useAuth } from '@/auth/AuthProvider'
import { Loading } from '@/ui/components'

/** Where the Identity Server sends the browser back (web). Native sign-in never lands here. */
export default function CallbackScreen() {
  const auth = useAuth()
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    if (!auth.completeSignIn) {
      router.replace('/')
      return
    }
    void auth.completeSignIn().then((returnTo) => router.replace(returnTo as never))
  }, [auth])

  return <Loading text="Signing you in…" />
}
