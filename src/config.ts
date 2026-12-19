/**
 * Build-time settings from EXPO_PUBLIC_* variables (see .env.example). Every value ships inside the
 * app, so none of them may be a secret. Expo inlines `process.env.EXPO_PUBLIC_*` only when written out
 * in full like this.
 */
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`${name} is not set. Copy .env.example to .env.local and fill it in.`)
  return value.replace(/\/+$/, '')
}

export const config = {
  /** NOAH Identity Server that issues the tokens. */
  oidcAuthority: required('EXPO_PUBLIC_OIDC_AUTHORITY', process.env.EXPO_PUBLIC_OIDC_AUTHORITY),
  /** Public PKCE client registered for this app in the Identity Server. */
  oidcClientId: process.env.EXPO_PUBLIC_OIDC_CLIENT_ID || 'solasta-installer',
  /** Dealer tenant proxy, sent as acr_values=tenant:<proxy> so the login page pins the tenant. */
  oidcTenant: process.env.EXPO_PUBLIC_OIDC_TENANT || undefined,
  /** Solasta API root. */
  apiBaseUrl: required('EXPO_PUBLIC_API_BASE_URL', process.env.EXPO_PUBLIC_API_BASE_URL),
}

/** Scopes the app asks for: the api/me endpoints accept `workforce` (policy TeamMember). */
export const OIDC_SCOPES = ['openid', 'profile', 'workforce', 'offline_access']
