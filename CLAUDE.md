# Scored

Live sports app. Expo SDK 58, React Native, TypeScript, expo-router. Android first. See @AGENTS.md for Expo rules.
Read `docs/PROGRESS.md` before starting; `docs/ARCHITECTURE.md` only when you need the layout.

## Commands
- `npm ci --legacy-peer-deps`
- `npx tsc --noEmit` (must pass)
- `npx expo export --platform android --output-dir /tmp/dist` (checks the JS bundles)
- `scripts/datatest.mts` runs the data layer against live services

## Rules
- Pushing to `main` builds and publishes an APK that users' in-app updater installs. Work on a branch.
- Running the "Build APK" workflow by hand on any branch also publishes a release.
- Real data only; show an empty state when something is missing.
- Network data goes through `src/data/cache.ts` (API-Sports has its own budgeted cache in `apisports.ts`).
- Colours come from `useTheme()` / `src/theme`; surfaces use `Glass`; touchables use `Press`.
- Long lists use `FlatList`.
