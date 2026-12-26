# Progress
## Done
- Milestone 1: first-pass audit (not every screen read in full).
- Milestone 2: CLAUDE.md and docs. Tool review: none installed (repo is small; revisit Serena if it grows, RTK is a per-machine choice).
- Milestone 3, News only: virtualised list, small thumbnails, 5 min cache with saved copy shown first, pull-to-refresh forces a fetch.

- Milestones 5-7, part: per-card-group styles with global defaults, built-in and saved presets, backup/restore/reset, motion settings, Home layout editor. Files: `src/theme/look.ts`, `src/state/presets.ts`, `src/state/useMotion.ts`, `src/ui/SettingsSections.tsx`, `app/home-editor.tsx`, `Glass.tsx`.

## Decisions
- Card styles apply per group (matches, tables, news, navigation, profiles, other), not per single card.
- Blur has two levels (the glass view's `clear` and `regular`); there is no continuous amount.
- Release = one merge of `overhaul` into `main`, only on the owner's go-ahead.

- News categories and summaries; 30 per source. League "Goals and form" view. Card spacing and contrast; tab-swipe and loading-pulse switches; compact Home cards.
- Career pages: height and clubs by year from the Wikipedia infobox (not yet checked against live articles).
- Saved data is pruned (30 days, 120 entries). Headlines are prefetched after launch.

## Version 2.0
- Dark, light and follow-phone themes. Sentence-case labels.
- Settings hub (`app/settings/[section].tsx`) with an About page. `/customize` is gone.
- Reorder and hide for Home, team page and match summary (`app/home-editor.tsx`, `layouts` in the store).
- Plain error messages, "not up to date" note, crash screen, not-found screen.

- Animations screen with a preview for each choice (`src/ui/AnimationStudio.tsx`): opening, card entrance, page transition, press, background.
- Smoothness: liquid glass level (`glass`: bar, cards, all, off; default bar), background layers cached as textures, only the first six cards animate in. Not yet measured on a device.

- Christmas looks: Snow and Santa (`assets/sleigh.png`, `assets/snowcap.png`).
- Colour picker for card styles (`src/ui/ColorPicker.tsx`); animation studio with more types; Discover strip on Home (`src/ui/Discover.tsx`, history facts in `src/data/facts.ts`). None of these checked on a device.

## Tested
Typecheck, Android JS bundle, pure logic under Node. **Not** run on a device; frame rate not measured. Lint not set up.

## Outstanding
- Moving cards between sections.
- Preferred foot and contract dates: no reliable free source found so far.
- Startup and other-screen profiling on a real device; transition polish; device QA.

## Known issues
- Release APKs are signed with `keystore/debug.keystore`, which is public. Owner to decide.
- No automated test suite or lint setup.
- Background alerts cover football only.

## Performance pass (not measured on a device)
- Owner wants full effects and no reduced "performance mode": make effects cheaper, never switch them off.
- Removed NativeWind and Tailwind (no component used them).
- Reanimated `ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS` on; Reanimated and Worklets built from source so it applies.
- Background, press feedback, live dot and loading pulse run on the native driver; glows and snow are small stretched images.

## Scorium
- Rare-answer free-kick game tab: `src/data/scorium.ts` (bank, rarity is editorial), `src/ui/FreeKick.tsx`, `app/(tabs)/scorium.tsx`. Daily 7, Unlimited, Packs.
- About 780 questions generated from year-by-year winner lists; unseen questions are asked first.
- Career lookup tries the exact article, then two searches. Not checked against live Wikipedia.
