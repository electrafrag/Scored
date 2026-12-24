# Architecture
- `app/` expo-router screens (this repo uses `app/`, not `src/app/`). `(tabs)/` is a swipeable pager: Home, Scores, Search, News, Profile.
- `src/ui/` components. `Glass` (surfaces), `Backdrop` (animated background), `Screen`, `TabBar`.
- `src/data/` ESPN (`espn.ts`, `espnStats.ts`), API-Sports (`apisports.ts`), F1/racing, EuroLeague, tennis, Wikipedia photos, `cache.ts`.
- `src/state/` `store.ts` (settings and follows, AsyncStorage key `scored:state:v1`), `useAsync.ts`.
- `src/services/` background match alerts, APK updater.
- `.github/workflows/` release build, launch smoke test, data probe.
- Customisation: settings shape in `src/theme/look.ts`; presets and backup in `src/state/presets.ts`; `Glass` takes `kind` to pick a card group.
