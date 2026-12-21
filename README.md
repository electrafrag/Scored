# Scored

Live scores, match centres, leagues, teams and players. React Native, Expo SDK 58, TypeScript. No Kotlin or Java application code.

## Stack
- expo-router, Reanimated 4 + Worklets, Gesture Handler, @gorhom/bottom-sheet
- @sbaiahmed1/react-native-blur: real background blur, and a native Liquid Glass shader on iOS 26+ and Android 13+
- NativeWind 4 (Tailwind 3), lucide-react-native, expo-image, expo-linear-gradient
- Data: ESPN public feed (scores, match centre, news), API-Sports v3 (leagues, teams, players, transfers, injuries), Jolpica (F1)

## Run
Glass needs native code, so Expo Go will not work. Use a development build or the CI APK.

    npm ci --legacy-peer-deps
    npx expo prebuild --platform android
    npx expo run:android

## API key
Never commit a key. Add it at runtime in Profile > Data, or add the GitHub secret `API_SPORTS_KEY` so CI bakes it into the build as `EXPO_PUBLIC_API_SPORTS_KEY`.

## Releases
Every push to `main` builds a signed APK and publishes it to Releases (`v1.0.<run>`). The in-app updater compares that tag with the installed build.
