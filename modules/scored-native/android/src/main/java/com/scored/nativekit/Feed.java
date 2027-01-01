package com.scored.nativekit;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;

/** Reads the followed teams' matches from ESPN, raises alerts for what changed and keeps the widget's copy. */
final class Feed {
  static final String ALERTS = "match-alerts";
  private static final String[] SPORTS = {"soccer/all", "basketball/nba"};
  private static final long HOUR = 3600_000L;

  static final class Match {
    String id, key, home, away, league, state, clock;
    int homeScore, awayScore;
    long kickoff;
  }

  static final class Result {
    boolean ok;     // at least one list was downloaded
    boolean partial; // at least one list could not be downloaded, so a match may be missing
    boolean active; // something followed is being played or about to start
    long next;      // the next followed kick-off, 0 when none is listed
    String line = "";
  }

  static SharedPreferences prefs(Context c) {
    return c.getSharedPreferences("scored-native", Context.MODE_PRIVATE);
  }

  /** `plan` looks at several days; otherwise only the lists that held a match worth watching. */
  static synchronized Result check(Context context, boolean plan) {
    Context c = context.getApplicationContext();
    SharedPreferences p = prefs(c);
    Result result = new Result();
    Set<String> followed = new LinkedHashSet<>();
    try {
      JSONArray names = new JSONArray(p.getString("teams", "[]"));
      for (int i = 0; i < names.length(); i++) followed.add(names.getString(i).toLowerCase(Locale.ROOT));
    } catch (Exception ignored) {
    }
    if (followed.isEmpty()) {
      p.edit().remove("widget").remove("watch").apply();
      ScoreWidget.draw(c);
      result.ok = true;
      return result;
    }

    Set<String> keys = new LinkedHashSet<>();
    if (!plan) keys.addAll(p.getStringSet("watch", new LinkedHashSet<>()));
    if (keys.isEmpty()) {
      SimpleDateFormat day = new SimpleDateFormat("yyyyMMdd", Locale.US);
      day.setTimeZone(TimeZone.getTimeZone("America/New_York"));
      long now = System.currentTimeMillis();
      for (String sport : SPORTS) {
        for (int d = -1; d <= 3; d++) keys.add(sport + "|" + day.format(new Date(now + d * 24 * HOUR)));
      }
    }

    Set<String> watched = new LinkedHashSet<>(p.getStringSet("watch", new LinkedHashSet<>()));
    Set<String> watch = new LinkedHashSet<>();
    List<Match> matches = new ArrayList<>();
    for (String key : keys) {
      String[] part = key.split("\\|");
      try {
        read(part[0], part[1], key, followed, matches);
        result.ok = true;
      } catch (Exception ignored) {
        // one list failing leaves the others; a match being followed in it is still on as far as we know
        result.partial = true;
        if (watched.contains(key)) {
          watch.add(key);
          result.active = true;
        }
      }
    }
    if (!result.ok) return result;

    long now = System.currentTimeMillis();
    JSONObject seen;
    try {
      seen = new JSONObject(p.getString("seen", "{}"));
    } catch (Exception e) {
      seen = new JSONObject();
    }
    Match shown = null;
    for (Match m : matches) {
      boolean live = m.state.equals("in");
      boolean soon = m.state.equals("pre") && m.kickoff < now + 10 * 60_000L && m.kickoff > now - 3 * HOUR;
      if (live || soon) {
        result.active = true;
        watch.add(m.key);
      }
      if (m.state.equals("pre") && m.kickoff > now && (result.next == 0 || m.kickoff < result.next)) result.next = m.kickoff;
      if (live) result.line = line(m);
      announce(c, p, seen, m);
      if (rank(m, now) >= 0 && (shown == null || rank(m, now) < rank(shown, now))) shown = m;
    }
    SharedPreferences.Editor edit = p.edit().putString("seen", seen.length() > 300 ? "{}" : seen.toString()).putStringSet("watch", watch);
    if (shown != null) edit.putString("widget", widget(shown, now));
    else if (plan && !result.partial) edit.remove("widget");
    edit.apply();
    ScoreWidget.draw(c);
    return result;
  }

  /** Lower is more interesting: live, then about to start or just finished, then later fixtures. */
  private static long rank(Match m, long now) {
    if (m.state.equals("in")) return 0;
    if (m.state.equals("post")) return now - m.kickoff < 20 * HOUR ? 1 + (now - m.kickoff) : -1;
    return m.kickoff > now - 3 * HOUR ? 1 + Math.max(0, m.kickoff - now) * 2 : -1;
  }

  private static String line(Match m) {
    if (m.state.equals("pre")) return m.home + " v " + m.away;
    return m.home + " " + m.homeScore + " - " + m.awayScore + " " + m.away;
  }

  private static String widget(Match m, long now) {
    try {
      String when = new SimpleDateFormat("EEE d MMM, HH:mm", Locale.getDefault()).format(new Date(m.kickoff));
      String status = m.state.equals("in") ? "Live " + m.clock : m.state.equals("post") ? "Full time" : when;
      String at = new SimpleDateFormat("HH:mm", Locale.getDefault()).format(new Date(now));
      boolean pre = m.state.equals("pre");
      return new JSONObject()
          .put("top", status + (m.league.isEmpty() ? "" : "  |  " + m.league))
          .put("home", pre ? m.home : m.homeScore + "   " + m.home)
          .put("away", pre ? m.away : m.awayScore + "   " + m.away)
          .put("foot", "Updated " + at)
          .toString();
    } catch (Exception e) {
      return "{}";
    }
  }

  private static void announce(Context c, SharedPreferences p, JSONObject seen, Match m) {
    try {
      JSONObject before = seen.optJSONObject(m.id);
      seen.put(m.id, new JSONObject().put("h", m.homeScore).put("a", m.awayScore).put("s", m.state));
      if (before == null || !p.getBoolean("live", false)) return;
      String was = before.getString("s");
      if (p.getBoolean("kickoff", true) && was.equals("pre") && m.state.equals("in")) {
        post(c, m.id, "Kick-off", m.home + " v " + m.away);
      }
      boolean scored = before.getInt("h") != m.homeScore || before.getInt("a") != m.awayScore;
      // basketball changes score every few seconds, so only football reports each one
      if (p.getBoolean("goals", true) && scored && !m.state.equals("pre") && m.key.startsWith("soccer")) {
        boolean down = m.homeScore < before.getInt("h") || m.awayScore < before.getInt("a");
        post(c, m.id, down ? "Score corrected" : "Goal " + m.clock, line(m));
      }
      if (p.getBoolean("final", true) && !was.equals("post") && m.state.equals("post")) {
        post(c, m.id, "Full time", line(m));
      }
    } catch (Exception ignored) {
    }
  }

  private static void read(String sport, String day, String key, Set<String> followed, List<Match> out) throws Exception {
    URL url = new URL("https://site.api.espn.com/apis/site/v2/sports/" + sport + "/scoreboard?dates=" + day + "&limit=500");
    HttpURLConnection con = (HttpURLConnection) url.openConnection();
    con.setConnectTimeout(8000);
    con.setReadTimeout(8000);
    StringBuilder body = new StringBuilder();
    try {
      if (con.getResponseCode() != 200) throw new IllegalStateException("status " + con.getResponseCode());
      try (InputStream in = con.getInputStream(); BufferedReader reader = new BufferedReader(new InputStreamReader(in, "UTF-8"))) {
        char[] chunk = new char[16384];
        for (int n; (n = reader.read(chunk)) > 0; ) body.append(chunk, 0, n);
      }
    } finally {
      con.disconnect();
    }
    JSONArray events = new JSONObject(body.toString()).optJSONArray("events");
    if (events == null) return;
    SimpleDateFormat iso = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm", Locale.US);
    iso.setTimeZone(TimeZone.getTimeZone("UTC"));
    for (int i = 0; i < events.length(); i++) {
      JSONObject ev = events.getJSONObject(i);
      JSONObject comp = ev.getJSONArray("competitions").getJSONObject(0);
      JSONArray sides = comp.getJSONArray("competitors");
      Match m = new Match();
      boolean mine = false;
      for (int s = 0; s < sides.length(); s++) {
        JSONObject side = sides.getJSONObject(s);
        JSONObject team = side.optJSONObject("team");
        String name = team == null ? "" : team.optString("displayName", team.optString("name"));
        mine = mine || followed.contains(name.toLowerCase(Locale.ROOT));
        if ("home".equals(side.optString("homeAway"))) {
          m.home = name;
          m.homeScore = side.optInt("score", 0);
        } else {
          m.away = name;
          m.awayScore = side.optInt("score", 0);
        }
      }
      if (!mine || m.home == null || m.away == null) continue;
      JSONObject status = ev.getJSONObject("status");
      JSONObject type = status.getJSONObject("type");
      if (type.optString("name").contains("POSTPONED") || type.optString("name").contains("CANCEL")) continue;
      m.id = ev.getString("id");
      m.key = key;
      m.state = type.optString("state", "pre");
      m.clock = status.optString("displayClock", "");
      JSONObject season = ev.optJSONObject("season");
      m.league = season == null ? "" : season.optString("slug", "").replace('-', ' ');
      m.kickoff = iso.parse(ev.getString("date").substring(0, 16)).getTime();
      out.add(m);
    }
  }

  static void channels(Context c) {
    if (Build.VERSION.SDK_INT < 26) return;
    NotificationManager nm = c.getSystemService(NotificationManager.class);
    nm.createNotificationChannel(new NotificationChannel(ALERTS, "Match alerts", NotificationManager.IMPORTANCE_HIGH));
    nm.createNotificationChannel(new NotificationChannel("live-watch", "Watching live matches", NotificationManager.IMPORTANCE_LOW));
  }

  static PendingIntent open(Context c) {
    Intent app = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
    return PendingIntent.getActivity(c, 0, app, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
  }

  static Notification.Builder builder(Context c, String channel) {
    Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, channel) : new Notification.Builder(c);
    return b.setSmallIcon(R.drawable.ic_scored_alert).setContentIntent(open(c));
  }

  private static void post(Context c, String id, String title, String text) {
    channels(c);
    try {
      c.getSystemService(NotificationManager.class)
          .notify((id + title).hashCode(), builder(c, ALERTS).setContentTitle(title).setContentText(text).setAutoCancel(true).build());
    } catch (SecurityException ignored) {
      // notifications are switched off for the app
    }
  }
}
