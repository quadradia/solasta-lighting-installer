# CLAUDE.md: Solasta Installer app

Read README.md first (what the app does, layout, commands) and AGENTS.md (Expo rules: use `npx expo install`, Expo Router in `src/app`, never hand-edit `ios/`/`android/`).

- Work tracking: a GitHub issue first, then a PR that says `Closes #<issue>`. Repo `quadradia/solasta-lighting-installer`, default branch `main`.
- `src/core` and `src/storage/offlineQueue.ts` must stay free of `react-native`, DOM and Expo imports (React and TanStack Query are fine) so the sales rep app (`quadradia/solasta-lighting-salesrep`, same stack) can share them as a package later.
- The DTOs in `src/core/api/types.ts` mirror the API's `Solasta.Business/Models/WRK` (`MyWorkDtos.cs`, `InstallJobDtos.cs`, `EarningDtos.cs`, `PayoutDtos.cs`). Change the API first, then the types.
- Every API answer is a DSM envelope; `createApiClient` unwraps `payload` and turns failures into `ApiError` with `errorId` (errorIEID) and `traceId` (Api-Trace-Id). Show both on errors so staff can find the request in the API logs.
- An installer only ever sees their own pay; crewmates' pay terms come blanked from the API. Never compute or show another person's pay.
- Platform files: `X.web.tsx` / `X.web.ts` is the web build, `X.tsx` / `X.ts` native. The web sign-in is a full-page redirect on purpose (popups break in installed iPhone PWAs).
- No secrets in the repo: every `EXPO_PUBLIC_*` value ships in the app. `.env.local` is git-ignored.
- Before a PR: `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build:web` must pass.
- Dev web port is 5176 (the sales rep app uses 5175).
