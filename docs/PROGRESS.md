# Progress
## Done
- Milestone 1: first-pass audit (not every screen read in full).
- Milestone 2: CLAUDE.md and docs. Tool review: none installed (repo is small; revisit Serena if it grows, RTK is a per-machine choice).
- Milestone 3, News only: virtualised list, small thumbnails, 5 min cache with saved copy shown first, pull-to-refresh forces a fetch.

- Milestones 5-7, part: per-card-group styles with global defaults, built-in and saved presets, backup/restore/reset, motion settings, Home layout editor. Files: `src/theme/look.ts`, `src/state/presets.ts`, `src/state/useMotion.ts`, `app/customize.tsx`, `app/home-editor.tsx`, `Glass.tsx`.

## Decisions
- Card styles apply per group (matches, tables, news, navigation, profiles, other), not per single card.
- Blur has two levels (the glass view's `clear` and `regular`); there is no continuous amount.
- Release = one merge of `overhaul` into `main`, only on the owner's go-ahead.

- News categories and summaries; 30 per source. League "Goals and form" view. Card spacing and contrast; tab-swipe and loading-pulse switches; compact Home cards.
- Career pages: height and clubs by year from the Wikipedia infobox (not yet checked against live articles).
- Saved data is pruned (30 days, 120 entries). Headlines are prefetched after launch.

## Tested
Typecheck, Android JS bundle, pure logic under Node. **Not** run on a device; frame rate not measured. Lint not set up.

## Outstanding
- Light and automatic themes: `colors` in `src/theme/tokens.ts` and many `rgba(255,255,255,…)` values are fixed; needs a token refactor and device checks.
- Moving cards between sections; layout editors for screens other than Home.
- Preferred foot and contract dates: no reliable free source found so far.
- Startup and other-screen profiling on a real device; transition polish; device QA.

## Known issues
- Release APKs are signed with `keystore/debug.keystore`, which is public. Owner to decide.
- No automated test suite or lint setup.
- Background alerts cover football only.
