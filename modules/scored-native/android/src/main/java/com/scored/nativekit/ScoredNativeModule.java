package com.scored.nativekit;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.provider.CalendarContract;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;

public class ScoredNativeModule extends ReactContextBaseJavaModule {
  ScoredNativeModule(ReactApplicationContext context) {
    super(context);
  }

  @Override
  public String getName() {
    return "ScoredNative";
  }

  /** Hands over who is followed and which alerts are wanted, then refreshes the widget and the alarms. */
  @ReactMethod
  public void sync(String teams, boolean live, boolean goals, boolean kickoff, boolean full) {
    Context c = getReactApplicationContext();
    Feed.prefs(c).edit().putString("teams", teams).putBoolean("live", live)
        .remove("watch").putBoolean("goals", goals).putBoolean("kickoff", kickoff).putBoolean("final", full).apply();
    if (live && !teams.equals("[]")) {
      try {
        LiveService.start(c);
        return;
      } catch (Exception ignored) {
        AlarmReceiver.schedule(c, System.currentTimeMillis() + 60_000L);
      }
    } else {
      AlarmReceiver.cancel(c);
      c.stopService(new Intent(c, LiveService.class));
    }
    new Thread(() -> Feed.check(c, true)).start();
  }

  /** Asks the launcher to place the widget; false when this launcher cannot do that. */
  @ReactMethod
  public void pinWidget(Promise promise) {
    Context c = getReactApplicationContext();
    AppWidgetManager manager = AppWidgetManager.getInstance(c);
    if (Build.VERSION.SDK_INT >= 26 && manager.isRequestPinAppWidgetSupported()) {
      promise.resolve(manager.requestPinAppWidget(new ComponentName(c, ScoreWidget.class), null, null));
    } else {
      promise.resolve(false);
    }
  }

  /** Opens the calendar app with the match filled in; the person decides whether to save it. */
  @ReactMethod
  public void addEvent(String title, String place, double begin, double end, Promise promise) {
    Intent i = new Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI)
        .putExtra(CalendarContract.Events.TITLE, title)
        .putExtra(CalendarContract.Events.EVENT_LOCATION, place)
        .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, (long) begin)
        .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, (long) end)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    try {
      getReactApplicationContext().startActivity(i);
      promise.resolve(true);
    } catch (Exception e) {
      promise.resolve(false);
    }
  }
}
