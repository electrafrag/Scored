#!/usr/bin/env bash
# Installs the APK on the emulator, walks the app and prints small screenshots (base64 JPEG) into the log.
APK="$1"
pip install -q pillow 2>/dev/null
adb shell settings put global hide_error_dialogs 1
adb install -r "$APK"
adb logcat -c
adb shell pm grant com.scored.rn android.permission.POST_NOTIFICATIONS
adb shell monkey -p com.scored.rn -c android.intent.category.LAUNCHER 1
sleep 1; adb exec-out screencap -p > /tmp/launch_early.png
sleep 25
shot() { # name
  adb exec-out screencap -p > "/tmp/$1.png"
  python3 - "$1" <<'PY'
import sys,base64,io
from PIL import Image
n=sys.argv[1]
im=Image.open(f'/tmp/{n}.png').convert('RGB')
w=420; im=im.resize((w,int(im.height*w/im.width)))
b=io.BytesIO(); im.save(b,'JPEG',quality=60)
print(f'SHOT_BEGIN {n}'); print(base64.b64encode(b.getvalue()).decode()); print('SHOT_END')
PY
}
W=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); WW=${W%x*}; HH=${W#*x}
DPI=$(adb shell wm density | grep -oE '[0-9]+' | tail -1); echo "SCREEN ${WW}x${HH} density ${DPI}"
find_xy() { # attribute value
  adb shell rm -f /sdcard/ui.xml
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  adb shell cat /sdcard/ui.xml 2>/dev/null | python3 -c '
import sys,re
a,v=sys.argv[1],sys.argv[2]
m=re.search(r"%s=\"%s\"[^>]*?bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]\"" % (a, re.escape(v)), sys.stdin.read())
if m:
    x1,y1,x2,y2=map(int,m.groups()); print((x1+x2)//2,(y1+y2)//2)
' "$1" "$2"
}
tap_on() { # attribute value
  xy=$(find_xy "$1" "$2")
  if [ -n "$xy" ]; then echo "TAP $2 at $xy"; adb shell input tap $xy; return 0; fi
  echo "TAP $2 NOT FOUND"; return 1
}
# swipes run along the empty left margin: on a slow emulator a swipe can arrive as a tap
down() { adb shell input swipe 8 $((HH*76/100)) 8 $((HH*28/100)) 350; }
up() { adb shell input swipe 8 $((HH*30/100)) 8 $((HH*90/100)) 150; }
top() { for i in 1 2 3 4 5 6; do up; done; sleep 3; }
scroll_to() { # attribute value: scroll down until it is on screen, clear of the tab bar
  for i in 1 2 3 4 5 6 7 8; do
    xy=$(find_xy "$1" "$2"); y=${xy#* }
    if [ -n "$xy" ] && [ "$y" -lt $((HH*85/100)) ]; then return 0; fi
    down; sleep 2
  done
  return 1
}
open_link() { adb shell "am start -a android.intent.action.VIEW -d '$1' com.scored.rn" >/dev/null; }
Y=$((HH*955/1000))
tab() { adb shell input tap $((WW*$1/1000)) $Y; }

shot onboarding
for i in 1 2 3 4; do adb shell input tap $((WW/2)) $((HH*915/1000)); sleep 5; done
sleep 20
shot home

tab 300; sleep 20; shot scores
down; sleep 4; shot scores_scrolled
# a busy day: Saturday's fixtures
top; tap_on text 26; sleep 15; shot scores_busy; down; sleep 4; shot scores_busy_scrolled
top
tap_on text Basketball; sleep 18; shot basketball
# yesterday's games are finished: open one and look at its box score
YDAY=$(( $(adb shell date +%-d | tr -d '\r') - 1 ))
tap_on text $YDAY; sleep 15
if tap_on text FT; then sleep 20; shot nba_match; down; sleep 4; shot nba_box; adb shell input keyevent KEYCODE_BACK; sleep 4; fi
# a football match with a long club name
top; tap_on text Football; sleep 20
if tap_on text FT; then sleep 20; shot long_names; adb shell input keyevent KEYCODE_BACK; sleep 4; fi
top; tap_on text Basketball; sleep 6
tap_on text "Formula 1"; sleep 25; shot f1; down; sleep 12; shot f1_drivers
top; tap_on text Football; sleep 4

# calendar and tab swipes
tab 300; sleep 5; top; shot calendar_strip
W2=$((WW*85/100)); tap_on content-desc "Open calendar" ; sleep 4; shot calendar_month; adb shell input keyevent KEYCODE_BACK; sleep 3
tab 100; sleep 6
adb shell input swipe $((WW*85/100)) $((HH*40/100)) $((WW*10/100)) $((HH*40/100)) 250; sleep 6; shot swiped_left
adb shell input swipe $((WW*10/100)) $((HH*40/100)) $((WW*85/100)) $((HH*40/100)) 250; sleep 6; shot swiped_date
# away from the date strip, a right swipe goes back a tab
adb shell input swipe $((WW*10/100)) $((HH*64/100)) $((WW*85/100)) $((HH*64/100)) 250; sleep 6; shot swiped_back
tab 500; sleep 22; shot search; down; sleep 10; shot search_more
tab 900; sleep 8; shot profile
down; sleep 4; shot theme
scroll_to content-desc Sunset && tap_on content-desc Sunset; sleep 2
scroll_to text Waves && tap_on text Waves; sleep 5; shot theme_waves
tab 100; sleep 8; shot home_waves
tab 900; sleep 6
up; up; up; sleep 3
scroll_to text "One colour" && tap_on text "One colour"; sleep 2
scroll_to content-desc "Colour #2AEA8A" && tap_on content-desc "Colour #2AEA8A"; sleep 2
scroll_to text Aurora && tap_on text Aurora; sleep 5; shot theme_one

open_link 'scored://league/eng.1'; sleep 18; shot league_table
tap_on text Fixtures; sleep 18; shot league_fixtures
open_link 'scored://league/eng.fa'; sleep 18; shot cup
open_link 'scored://team/86?league=esp.1'; sleep 22; shot team; down; sleep 6; shot team_over2; down; sleep 4; shot team_over3; top
tap_on text Squad; sleep 25; shot squad
up; sleep 3; tap_on text Results; sleep 6; tap_on text FT; sleep 20; shot match
tap_on text Lineups; sleep 25; down; sleep 6; shot lineups; down; sleep 8; shot lineups_more
up; sleep 3; tap_on text "Market value"; sleep 6; shot lineups_value
tap_on text Age; sleep 5; shot lineups_age
open_link 'scored://player/253989'; sleep 25; shot player; down; sleep 6; shot player_more
open_link 'scored://player/1966?sport=basketball&league=nba'; sleep 22; shot nba_player
shot_file() { cp "$1" "/tmp/$2.png"; python3 - "$2" <<'PY2'
import sys,base64,io
from PIL import Image
n=sys.argv[1]; im=Image.open(f'/tmp/{n}.png').convert('RGB'); im=im.resize((420,int(im.height*420/im.width)))
b=io.BytesIO(); im.save(b,'JPEG',quality=60)
print(f'SHOT_BEGIN {n}'); print(base64.b64encode(b.getvalue()).decode()); print('SHOT_END')
PY2
}
shot_file /tmp/launch_early.png launch
# cold start again to catch the opening animation
adb shell am force-stop com.scored.rn; sleep 2
# capture on the device itself, back to back, so the short animation is not missed
adb shell 'monkey -p com.scored.rn -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; for i in 01 02 03 04 05 06 07 08 09 10 11 12; do screencap -p /sdcard/op$i.png; done'
for i in 01 02 03 04 05 06 07 08 09 10 11 12; do adb pull /sdcard/op$i.png /tmp/op$i.png >/dev/null; shot_file /tmp/op$i.png open_$i; done
adb logcat -d > logcat.txt
echo "--- process alive? ---"
adb shell pidof com.scored.rn || echo "NOT RUNNING"
echo "--- crash lines ---"
grep -E "FATAL EXCEPTION|ANR in com.scored|ReactNativeJS.*(Error|error|TypeError)|SIGSEGV|Fatal signal" logcat.txt | head -40
