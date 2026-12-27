package com.scored.nativekit;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/** Wakes the live service shortly before a followed team plays, and after a restart of the phone. */
public class AlarmReceiver extends BroadcastReceiver {
  @Override
  public void onReceive(Context context, Intent intent) {
    if (!Feed.prefs(context).getBoolean("live", false)) return;
    try {
      LiveService.start(context);
    } catch (Exception e) {
      // the phone refused to start the service: check once instead and try again later
      final PendingResult pending = goAsync();
      new Thread(() -> {
        try {
          Feed.check(context, false);
          schedule(context, System.currentTimeMillis() + 15 * 60_000L);
        } finally {
          pending.finish();
        }
      }).start();
    }
  }

  private static PendingIntent intent(Context c) {
    return PendingIntent.getBroadcast(c, 1, new Intent(c, AlarmReceiver.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
  }

  static void schedule(Context c, long at) {
    AlarmManager alarms = c.getSystemService(AlarmManager.class);
    if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) {
      alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent(c));
    } else {
      alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent(c));
    }
  }

  static void cancel(Context c) {
    c.getSystemService(AlarmManager.class).cancel(intent(c));
  }
}
