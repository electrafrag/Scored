# Scored

Live scores, match centres, leagues, teams and players. React Native, Expo SDK 58, TypeScript. No Kotlin or Java application code.

## Stack
- expo-router, Reanimated 4 + Worklets, Gesture Handler, @gorhom/bottom-sheet
- @sbaiahmed1/react-native-blur: real background blur, and a native Liquid Glass shader on iOS 26+ and Android 13+
- lucide-react-native, expo-image, expo-linear-gradient
- Data: ESPN public feed (scores, match centre, news), API-Sports v3 (leagues, teams, players, transfers, injuries), Jolpica (F1)

## Run
Glass needs native code, so Expo Go will not work. Use a development build or the CI APK.

    npm ci --legacy-peer-deps
    npx expo prebuild --platform android
    npx expo run:android

## API key
Never commit a key, and never build one into the app: releases are public, so anyone could read it out of the APK. Add it at runtime in Settings > Data and backup. No screen needs one at the moment.

## Signing
Until a private key is set up, releases are signed with `keystore/debug.keystore`, which is public. To use a private key:

    keytool -genkeypair -keystore private.keystore -alias androiddebugkey -storepass android -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Scored"
    base64 -w0 private.keystore

Save the output as the GitHub secret `SIGNING_KEYSTORE_BASE64` and keep `private.keystore` somewhere safe: without it no update can be published. Android refuses an update signed with a different key, so everyone has to uninstall the app and install it again once (share a backup from Settings > Data and backup first).

## Releases
Every push to `main` builds a signed APK and publishes it to Releases (`v1.0.<run>`). The in-app updater compares that tag with the installed build.

## Scorium question data
`assets/scorium.json` is built by `scripts/questions.py` from: jfjelstul/worldcup and jfjelstul/englishfootball (CC BY-SA 4.0), f1db/f1db (CC BY 4.0), martj42/international_results (CC0), NocturneBear/NBA-Data-2010-2024. The generated file is shared under CC BY-SA 4.0.
