/**
 * Sign-in, the same on every platform. The web build uses oidc-client-ts with a full-page redirect
 * (popups break in installed iPhone PWAs); a native build uses expo-auth-session. Both do
 * authorization code + PKCE against the NOAH Identity Server and keep a refresh token on the device.
 */
export interface SignedInUser {
  /** The login's id (the token's sub), which the API matches to WRK.TeamMembers.UserId. */
  id: string
  name: string
  email?: string
}

export interface AuthState {
  status: 'loading' | 'signedOut' | 'signedIn'
  user: SignedInUser | null
  /** The last sign-in failure, shown on the sign-in screen. */
  error: string | null
  signIn(returnTo?: string): Promise<void>
  signOut(): Promise<void>
  /** A valid access token (renewed with the refresh token when it is about to expire), or null. */
  getAccessToken(): Promise<string | null>
  /** Web only: finishes the redirect back from the Identity Server and returns where to go next. */
  completeSignIn?(): Promise<string>
}

/** The display name from ID token claims. */
export function nameFromClaims(claims: Record<string, unknown>): string {
  const pick = (key: string) => (typeof claims[key] === 'string' ? (claims[key] as string) : '')
  return (
    pick('name') ||
    [pick('given_name'), pick('family_name')].filter(Boolean).join(' ') ||
    pick('email') ||
    pick('preferred_username')
  )
}

/** Only same-app paths are allowed as a place to return to after sign-in. */
export function safeReturnTo(value: unknown): string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/'
}
