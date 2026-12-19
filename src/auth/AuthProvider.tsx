import * as AuthSession from 'expo-auth-session'
import * as WebBrowser from 'expo-web-browser'
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { config, OIDC_SCOPES } from '../config'
import { createDeviceStore } from '../storage/deviceStore'
import { nameFromClaims, type AuthState, type SignedInUser } from './types'

/**
 * Native sign-in (iOS and Android builds) with expo-auth-session: the Identity Server's login page in
 * the system browser, back to the app's `solasta-installer://callback`, then the code is exchanged in
 * the app with PKCE. The tokens are kept in SecureStore. The web build uses AuthProvider.web.tsx.
 */
WebBrowser.maybeCompleteAuthSession()

const AuthContext = createContext<AuthState | null>(null)
const store = createDeviceStore('auth')
const TOKENS_KEY = 'tokens'

interface StoredTokens {
  accessToken: string
  refreshToken?: string
  idToken?: string
  /** Epoch seconds. */
  expiresAt: number
}

function decodeClaims(jwt: string | undefined): Record<string, unknown> {
  const part = jwt?.split('.')[1]
  if (!part) return {}
  try {
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(globalThis.atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))) as Record<string, unknown>
  } catch {
    return {}
  }
}

function userOf(tokens: StoredTokens | null): SignedInUser | null {
  if (!tokens) return null
  const claims = { ...decodeClaims(tokens.accessToken), ...decodeClaims(tokens.idToken) }
  return { id: String(claims.sub ?? ''), name: nameFromClaims(claims), email: claims.email as string | undefined }
}

function fromResponse(response: AuthSession.TokenResponse, previous?: StoredTokens | null): StoredTokens {
  return {
    accessToken: response.accessToken,
    refreshToken: response.refreshToken ?? previous?.refreshToken,
    idToken: response.idToken ?? previous?.idToken,
    expiresAt: (response.issuedAt ?? Math.floor(Date.now() / 1000)) + (response.expiresIn ?? 3600),
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [tokens, setTokens] = useState<StoredTokens | null>(null)
  const [status, setStatus] = useState<AuthState['status']>('loading')
  const [error, setError] = useState<string | null>(null)
  const discoveryRef = useRef<AuthSession.DiscoveryDocument | null>(null)
  const refreshing = useRef<Promise<StoredTokens | null> | null>(null)

  async function discovery() {
    discoveryRef.current ??= await AuthSession.fetchDiscoveryAsync(config.oidcAuthority)
    return discoveryRef.current
  }

  async function save(next: StoredTokens | null) {
    if (next) await store.set(TOKENS_KEY, JSON.stringify(next))
    else await store.remove(TOKENS_KEY)
    setTokens(next)
    setStatus(next ? 'signedIn' : 'signedOut')
  }

  useEffect(() => {
    void store.get(TOKENS_KEY).then((raw) => {
      const saved = raw ? (JSON.parse(raw) as StoredTokens) : null
      setTokens(saved)
      setStatus(saved ? 'signedIn' : 'signedOut')
    })
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      status,
      user: userOf(tokens),
      error,
      async signIn() {
        setError(null)
        try {
          const doc = await discovery()
          const redirectUri = AuthSession.makeRedirectUri({ scheme: 'solasta-installer', path: 'callback' })
          const request = new AuthSession.AuthRequest({
            clientId: config.oidcClientId,
            redirectUri,
            scopes: OIDC_SCOPES,
            usePKCE: true,
            extraParams: config.oidcTenant ? { acr_values: `tenant:${config.oidcTenant}` } : undefined,
          })
          const result = await request.promptAsync(doc)
          if (result.type !== 'success') {
            if (result.type === 'error') setError(result.error?.message ?? 'Sign-in failed.')
            return
          }
          const response = await AuthSession.exchangeCodeAsync(
            {
              clientId: config.oidcClientId,
              code: result.params.code,
              redirectUri,
              extraParams: { code_verifier: request.codeVerifier ?? '' },
            },
            doc,
          )
          await save(fromResponse(response))
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Sign-in failed.')
        }
      },
      async signOut() {
        const current = tokens
        await save(null)
        if (current?.refreshToken) {
          try {
            await AuthSession.revokeAsync(
              { token: current.refreshToken, tokenTypeHint: 'refresh_token' as AuthSession.TokenTypeHint, clientId: config.oidcClientId },
              await discovery(),
            )
          } catch {
            // Signed out on the phone either way.
          }
        }
      },
      async getAccessToken() {
        const current = tokens
        if (!current) return null
        if (current.expiresAt - 60 > Date.now() / 1000) return current.accessToken
        if (!current.refreshToken) return null
        refreshing.current ??= (async () => {
          try {
            const response = await AuthSession.refreshAsync(
              { clientId: config.oidcClientId, refreshToken: current.refreshToken },
              await discovery(),
            )
            const next = fromResponse(response, current)
            await save(next)
            return next
          } catch {
            await save(null)
            return null
          } finally {
            refreshing.current = null
          }
        })()
        return (await refreshing.current)?.accessToken ?? null
      },
    }),
    [status, tokens, error],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>.')
  return value
}
