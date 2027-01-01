package com.scored.nativekit;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

/**
 * Checks the followed matches once a minute while one is being played, with a notification showing that it
 * is doing so, then stops and sets an alarm for the next kick-off.
 */
public class LiveService extends Service {
  private static final int ID = 7001;
  private volatile Thread worker;

  static void start(Context c) {
    Intent i = new Intent(c, LiveService.class);
    if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i);
    else c.startService(i);
  }

  private Notification watching(String line) {
    return Feed.builder(this, "live-watch").setContentTitle("Scored is watching your matches").setContentText(line).setOngoing(true).setOnlyAlertOnce(true).build();
  }

  @Override
  public int onStartCommand(Intent intent, int flags, int startId) {
    Feed.channels(this);
    if (Build.VERSION.SDK_INT >= 34) startForeground(ID, watching("Checking fixtures"), ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
    else startForeground(ID, watching("Checking fixtures"));
    if (worker == null) {
      worker = new Thread(this::run);
      worker.start();
    }
    return START_STICKY;
  }

  private void run() {
    Thread me = Thread.currentThread();
    boolean plan = true;
    boolean active = false;
    int failures = 0;
    int rounds = 0;
    long next = System.currentTimeMillis() + 15 * 60_000L;
    while (worker == me && Feed.prefs(this).getBoolean("live", false)) {
      // every tenth round looks at all the days again, to catch another followed match
      boolean full = plan || ++rounds % 10 == 0;
      Feed.Result r = Feed.check(this, full);
      if (r.ok) {
        failures = r.partial ? failures + 1 : 0;
        plan = false;
        active = r.active;
        // with nothing listed, look again in half a day
        next = r.next > 0 ? Math.min(r.next - 2 * 60_000L, System.currentTimeMillis() + 12 * 3600_000L) : System.currentTimeMillis() + 12 * 3600_000L;
        // a list was missing, so "nothing on" cannot be trusted for long
        if (r.partial) next = Math.min(next, System.currentTimeMillis() + 15 * 60_000L);
        if (failures > 30) break;
        if (!active) {
          if (full) break;
          plan = true; // look at all the days once before sleeping
          continue;
        }
        getSystemService(NotificationManager.class).notify(ID, watching(r.line.isEmpty() ? "Waiting for kick-off" : r.line));
      } else if (!active || ++failures > 30) {
        next = System.currentTimeMillis() + 15 * 60_000L;
        break;
      }
      try {
        Thread.sleep(60_000L);
      } catch (InterruptedException e) {
        break;
      }
    }
    if (worker != me) return;
    if (Feed.prefs(this).getBoolean("live", false)) AlarmReceiver.schedule(this, Math.max(next, System.currentTimeMillis() + 60_000L));
    worker = null;
    stopForeground(true);
    stopSelf();
  }

  @Override
  public void onDestroy() {
    Thread t = worker;
    worker = null;
    if (t != null) t.interrupt();
    super.onDestroy();
  }

  @Override
  public IBinder onBind(Intent intent) {
    return null;
  }
}
