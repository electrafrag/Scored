#!/usr/bin/env bash
# Installs the APK on the emulator, launches it, walks the tabs and prints small screenshots (base64 JPEG) into the log.
APK="$1"
pip install -q pillow 2>/dev/null
adb shell settings put global hide_error_dialogs 1
adb install -r "$APK"
adb logcat -c
adb shell pm grant com.scored.rn android.permission.POST_NOTIFICATIONS
adb shell monkey -p com.scored.rn -c android.intent.category.LAUNCHER 1
sleep 25
shot() { # name
  adb exec-out screencap -p > "/tmp/$1.png"
  python3 - "$1" <<'PY'
import sys,base64,io
from PIL import Image
n=sys.argv[1]
im=Image.open(f'/tmp/{n}.png').convert('RGB')
w=480; im=im.resize((w,int(im.height*w/im.width)))
b=io.BytesIO(); im.save(b,'JPEG',quality=62)
print(f'SHOT_BEGIN {n}'); print(base64.b64encode(b.getvalue()).decode()); print('SHOT_END')
PY
}
W=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); WW=${W%x*}; HH=${W#*x}
shot onboarding
for i in 1 2 3 4; do adb shell input tap $((WW/2)) $((HH*915/1000)); sleep 5; done
sleep 15
shot home
Y=$((HH*955/1000))
for t in "scores 300" "search 500" "news 700" "profile 900"; do
  set -- $t
  adb shell input tap $((WW*$2/1000)) $Y
  sleep 12
  shot $1
done
adb logcat -d > logcat.txt
echo "--- process alive? ---"
adb shell pidof com.scored.rn || echo "NOT RUNNING"
echo "--- crash lines ---"
grep -E "FATAL EXCEPTION|ReactNativeJS.*(Error|error)|SIGSEGV|Fatal signal" logcat.txt | head -40
