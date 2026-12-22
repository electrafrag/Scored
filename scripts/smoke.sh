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
# Profile further down, then the inner screens (deep links).
adb shell input swipe $((WW/2)) $((HH*75/100)) $((WW/2)) $((HH*25/100)) 400; sleep 4; shot profile_more
DPI=$(adb shell wm density | grep -oE '[0-9]+' | tail -1); echo "SCREEN ${WW}x${HH} density ${DPI}"
tap_text() { # label fallback_x_dp fallback_y_dp
  adb shell rm -f /sdcard/ui.xml
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  xy=$(adb shell cat /sdcard/ui.xml 2>/dev/null | python3 -c '
import sys,re
m=re.search(r"text=\"%s\"[^>]*bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]\"" % re.escape(sys.argv[1]), sys.stdin.read())
if m:
    a,b,c,d=map(int,m.groups()); print((a+c)//2,(b+d)//2)
' "$1")
  if [ -n "$xy" ]; then echo "TAP $1 found at $xy"; else xy="$(($2*DPI/160)) $(($3*DPI/160))"; echo "TAP $1 fallback $xy"; fi
  adb shell input tap $xy
}
open_link() { adb shell "am start -a android.intent.action.VIEW -d '$1' com.scored.rn" >/dev/null; }
open_link 'scored://league/esp.1'; sleep 18; shot league_table
tap_text Fixtures 130 117; sleep 22; shot league_fixtures
tap_text Results 216 117; sleep 22; shot league_results
tap_text Scorers 300 117; sleep 25; shot league_scorers
open_link 'scored://team/86?league=esp.1'; sleep 22; shot team
open_link 'scored://player/253989'; sleep 22; shot player
adb logcat -d > logcat.txt
echo "--- process alive? ---"
adb shell pidof com.scored.rn || echo "NOT RUNNING"
echo "--- crash lines ---"
grep -E "FATAL EXCEPTION|ReactNativeJS.*(Error|error)|SIGSEGV|Fatal signal" logcat.txt | head -40
