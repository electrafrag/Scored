package com.scored.nativekit;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.widget.RemoteViews;

import org.json.JSONObject;

/** Home screen widget: the followed team's live score, latest result or next match. */
public class ScoreWidget extends AppWidgetProvider {
  static void draw(Context c) {
    AppWidgetManager manager = AppWidgetManager.getInstance(c);
    int[] ids = manager.getAppWidgetIds(new ComponentName(c, ScoreWidget.class));
    if (ids.length == 0) return;
    RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.score_widget);
    JSONObject data = null;
    try {
      data = new JSONObject(Feed.prefs(c).getString("widget", ""));
    } catch (Exception ignored) {
    }
    boolean none = Feed.prefs(c).getString("teams", "[]").equals("[]");
    v.setTextViewText(R.id.widget_top, data == null ? "Scored" : data.optString("top"));
    v.setTextViewText(R.id.widget_home, data != null ? data.optString("home") : none ? "Follow a team" : "No match listed");
    v.setTextViewText(R.id.widget_away, data != null ? data.optString("away") : "");
    v.setTextViewText(R.id.widget_foot, data != null ? data.optString("foot") : none ? "Open Scored and tap Follow" : "Checked for the next few days");
    v.setOnClickPendingIntent(R.id.widget_root, Feed.open(c));
    manager.updateAppWidget(ids, v);
  }

  @Override
  public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    draw(context);
    final PendingResult pending = goAsync();
    new Thread(() -> {
      try {
        Feed.check(context, true);
      } finally {
        pending.finish();
      }
    }).start();
  }
}
