# Progress (branch `overhaul`)
## Done
- Milestone 1: first-pass audit (not every screen read in full).
- Milestone 2: CLAUDE.md and docs. Tool review: none installed (repo is small; revisit Serena if it grows, RTK is a per-machine choice).
- Milestone 3, News only: virtualised list, small thumbnails, 5 min cache with saved copy shown first, pull-to-refresh forces a fetch.

## Tested
Typecheck, Android JS bundle, cache behaviour under Node. **Not** run on a device; frame rate not measured.

## Outstanding
Rest of milestone 3 (startup, other screens), then milestones 4-9 of the brief.

## Known issues
- Release APKs are signed with `keystore/debug.keystore`, which is public. Owner to decide.
- ESPN responses are cached in AsyncStorage with no size limit or eviction.
- No automated test suite or lint setup.
- Background alerts cover football only.
