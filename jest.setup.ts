// Tests never call the real API; fixed settings let src/config.ts load.
process.env.EXPO_PUBLIC_OIDC_AUTHORITY = 'https://identity.test'
process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.test'
