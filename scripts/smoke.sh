#!/usr/bin/env bash
# Installs the APK on the emulator, launches it and captures logcat so launch crashes are visible.
APK="$1"
adb install -r "$APK"
adb logcat -c
adb shell monkey -p com.scored.rn -c android.intent.category.LAUNCHER 1
sleep 30
adb logcat -d > logcat.txt
echo "--- process alive? ---"
adb shell pidof com.scored.rn || echo "NOT RUNNING"
echo "--- crash lines ---"
grep -E "FATAL EXCEPTION|AndroidRuntime|ReactNativeJS|SIGSEGV|Fatal signal|libc.*Fatal|com.scored.rn.*died" logcat.txt | head -80
