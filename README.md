# Solasta Installer

The app Solasta installers use in the field: their assigned jobs (with the customer's address and phone), logging each work day (a crew lead also logs their helpers' days), and their own earnings and payouts.

It starts as a **progressive web app** and is built with **Expo** (React Native + React Native for Web), so the same screens become iPhone and Android apps later with EAS builds instead of a rewrite.

## What it talks to

- **Solasta API** (`quadradia/solasta-lighting-est-api`), the `api/me` endpoints (`MeController`, policy `TeamMember`). The API finds the `WRK.TeamMembers` row linked to the login; a login with no team member gets 403.
- **NOAH Identity Server** (`quadradia/noahidentityserver`), public client `solasta-installer`: authorization code + PKCE, scopes `openid profile workforce offline_access`.

## Run it

```bash
npm install
cp .env.example .env.local   # fill in the Identity Server, tenant and API URLs
npm run web                  # http://localhost:5176
```

`http://localhost:5176/callback` must be a redirect URI of the `solasta-installer` client for local sign-in.

| Command | Does |
| --- | --- |
| `npm run web` | Dev server for the web app on port 5176 |
| `npm test` | Jest (jest-expo) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | `expo lint` |
| `npm run build:web` | Exports the PWA to `dist/` and writes `dist/sw.js` |

## Deploying the PWA

Production is the Cloudflare Worker `solasta-lighting-installer` (static assets only, like the admin app) at `https://installers.mysolasta.com`:

```powershell
git checkout main; git pull
npm ci
npm run deploy   # build:web with .env.production, then wrangler deploy
```

`.env.production` holds the production Identity Server, tenant and API. The origin must be in the `solasta-installer` client's redirect, post-logout and CORS lists (NOAH Identity Server migration `20261219_1530_AddSolastaInstallerClient`) and in the API's `Cors:AllowedOrigins`. `public/_headers` keeps `index.html`, `sw.js` and `manifest.json` uncached so new builds reach installed apps; the hashed files under `_expo/` are cached for a year. Unknown paths fall back to `index.html` (`/callback` and `/jobs/...` are client routes).

Installing on a phone: open the site in Safari (iPhone: Share > Add to Home Screen) or Chrome (Install app).

## Layout

```
src/
├── app/                 Screens (Expo Router): (tabs)/index jobs, pay, me; jobs/[proxy]; jobs/[proxy]/log; payouts/[proxy]; sign-in; callback
├── core/                No browser or native imports: shareable with the sales rep app
│   ├── api/client.ts    fetch + DSM envelope unwrapping, ApiError (message, field errors, error and trace ids)
│   ├── api/me.ts        api/me endpoints
│   ├── api/types.ts     DTOs, kept in step with Solasta.Business/Models/WRK
│   ├── hooks.tsx        TanStack Query hooks, WorkProvider
│   ├── workLog.ts       Work-day rules (who can be logged, required hours/feet, no future or repeated days)
│   └── format.ts        Money, dates (work dates never shift a day), address, maps and phone links
├── auth/                One AuthState interface; AuthProvider.web.tsx (oidc-client-ts, full-page redirect) and AuthProvider.tsx (native, expo-auth-session)
├── storage/             Device storage (IndexedDB on web, SecureStore on native) and the offline work-day queue
├── features/            Pieces shared by screens
└── ui/                  Theme (Solasta dark palette) and components
```

## Offline

A work day logged without signal is saved on the phone (`storage/offlineQueue.ts`) and sent in order when the phone is back online, the app comes back to the front, or every minute. A day the API refuses (for example already logged) is kept with the reason on the Me tab to retry or discard. The service worker caches only the app's own files, so the installed app opens without signal; it never caches API answers.
