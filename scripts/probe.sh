#!/usr/bin/env bash
# Runs the app's own data layer against the live services from a GitHub runner.
set -e
npm ci --legacy-peer-deps --no-audit --no-fund >/dev/null 2>&1
npx --yes esbuild@0.25.0 scripts/datatest.mts --bundle --platform=node --format=esm --outfile=/tmp/datatest.mjs \
  --alias:@react-native-async-storage/async-storage=./scripts/stubs/storage.js --alias:react=./scripts/stubs/react.js
timeout 240 node /tmp/datatest.mjs
