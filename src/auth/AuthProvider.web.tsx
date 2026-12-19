import { UserManager, type StateStore, type User } from 'oidc-client-ts'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { config, OIDC_SCOPES } from '../config'
import { createDeviceStore } from '../storage/deviceStore'
import { nameFromClaims, safeReturnTo, type AuthState, type SignedInUser } from './types'

const AuthContext = createContext<AuthState | null>(null)

/** oidc-client-ts keeps the signed-in user in IndexedDB, so an installed PWA stays signed in. */
function idbStateStore(): StateStore {
  const store = createDeviceStore('auth')
  return {
    set: (key, value) => store.set(key, value),
    get: (key) => store.get(key),
    async remove(key) {
      const value = await store.get(key)
      await store.remove(key)
      return value
    },
    getAllKeys: () => store.keys(),
  }
}

let manager: UserManager | null = null
function userManager(): UserManager {
  manager ??= new UserManager({
    authority: config.oidcAuthority,
    client_id: config.oidcClientId,
    redirect_uri: `${window.location.origin}/callback`,
    post_logout_redirect_uri: `${window.location.origin}/`,
    response_type: 'code',
    scope: OIDC_SCOPES.join(' '),
    // Refresh tokens are one-time use on the server, so each renewal rotates them.
    automaticSilentRenew: true,
    userStore: idbStateStore(),
    extraQueryParams: config.oidcTenant ? { acr_values: `tenant:${config.oidcTenant}` } : undefined,
  })
  return manager
}

/**
 * Finishes the redirect back from the Identity Server once per page load. The root layout shows
 * a loading screen (and no routes) while the status is loading, so the provider must finish the
 * callback itself: waiting for the callback screen to mount would wait forever.
 */
let callback: Promise<User> | null = null
function finishCallback(): Promise<User> {
  callback ??= userManager().signinRedirectCallback()
  return callback
}

function toUser(user: User | null): SignedInUser | null {
  if (!user || (user.expired && !user.refresh_token)) return null
  return { id: user.profile.sub, name: nameFromClaims(user.profile), email: user.profile.email }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SignedInUser | null>(null)
  const [status, setStatus] = useState<AuthState['status']>('loading')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const um = userManager()
    const onLoaded = (u: User) => {
      setUser(toUser(u))
      setStatus('signedIn')
    }
    const onUnloaded = () => {
      setUser(null)
      setStatus('signedOut')
    }
    um.events.addUserLoaded(onLoaded)
    um.events.addUserUnloaded(onUnloaded)
    um.events.addSilentRenewError((e) => setError(e.message))
    if (window.location.pathname === '/callback') {
      finishCallback().then(
        (u) => {
          setUser(toUser(u))
          setStatus('signedIn')
        },
        (e: unknown) => {
          setError(e instanceof Error ? e.message : 'Sign-in failed.')
          setStatus('signedOut')
        },
      )
    } else {
      void um.getUser().then((u) => {
        const signedIn = toUser(u)
        setUser(signedIn)
        setStatus(signedIn ? 'signedIn' : 'signedOut')
      })
    }
    return () => {
      um.events.removeUserLoaded(onLoaded)
      um.events.removeUserUnloaded(onUnloaded)
    }
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      status,
      user,
      error,
      async signIn(returnTo) {
        setError(null)
        await userManager().signinRedirect({ state: { returnTo: safeReturnTo(returnTo) } })
      },
      async signOut() {
        const um = userManager()
        const current = await um.getUser()
        await um.removeUser()
        if (current?.id_token) await um.signoutRedirect({ id_token_hint: current.id_token })
      },
      async getAccessToken() {
        const um = userManager()
        let current = await um.getUser()
        // Renew a token that is gone or ends within a minute.
        if (current && (current.expires_in ?? 0) < 60 && current.refresh_token) {
          try {
            current = await um.signinSilent()
          } catch {
            current = null
          }
        }
        return current && !current.expired ? current.access_token : null
      },
      async completeSignIn() {
        // The same sign-in the provider finished on load; only the place to return to is new here.
        try {
          const signedIn = await finishCallback()
          return safeReturnTo((signedIn.state as { returnTo?: string } | undefined)?.returnTo)
        } catch {
          return '/sign-in'
        }
      },
    }),
    [status, user, error],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>.')
  return value
}
