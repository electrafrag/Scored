# Progress (branch `overhaul`)
Released: v1.0.30. Since then, unreleased: Customize rebuilt as a hub (`app/customize/`, `src/ui/settings.tsx`), News redesigned with lead story, competition filters and paging.
## Done
- Milestone 1: first-pass audit (not every screen read in full).
- Milestone 2: CLAUDE.md and docs. Tool review: none installed (repo is small; revisit Serena if it grows, RTK is a per-machine choice).
- Milestone 3, News only: virtualised list, small thumbnails, 5 min cache with saved copy shown first, pull-to-refresh forces a fetch.

- Milestones 5-7, part: per-card-group styles with global defaults, built-in and saved presets, backup/restore/reset, motion settings, Home layout editor. Files: `src/theme/look.ts`, `src/state/presets.ts`, `src/state/useMotion.ts`, `app/customize/`, `app/home-editor.tsx`, `Glass.tsx`.

## Decisions
- Card styles apply per group (matches, tables, news, navigation, profiles, other), not per single card.
- Blur has two levels (the glass view's `clear` and `regular`); there is no continuous amount.
- Release = one merge of `overhaul` into `main`, only on the owner's go-ahead.

## Tested
Typecheck, Android JS bundle, cache / settings / backup logic under Node. **Not** run on a device; no screen seen, no gesture tried, frame rate not measured. Lint not set up.

## Outstanding
- Performance: startup, profiling other screens.
- Data audit and additions (milestone 4), older-article loading beyond what the feeds return.
- Light and automatic themes; padding, spacing, density, contrast controls; resizing cards and moving them between sections; layouts for screens other than Home.
- Per-category animation controls, transition polish.
- Final polish and device QA (milestones 8-9).

## Known issues
- Release APKs are signed with `keystore/debug.keystore`, which is public. Owner to decide.
- ESPN responses are cached in AsyncStorage with no size limit or eviction.
- No automated test suite or lint setup.
- Background alerts cover football only.
