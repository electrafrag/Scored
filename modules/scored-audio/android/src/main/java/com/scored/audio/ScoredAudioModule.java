package com.scored.audio;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.media.MediaMetadata;
import android.media.audiofx.Visualizer;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.provider.Settings;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableArray;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;

/** Reads how loud the phone's own sound output is in a few frequency bands. Nothing is recorded or stored. */
public class ScoredAudioModule extends ReactContextBaseJavaModule {
  private static final int BANDS = 6;
  private Visualizer visualizer;

  ScoredAudioModule(ReactApplicationContext context) {
    super(context);
  }

  @Override
  public String getName() {
    return "ScoredAudio";
  }

  @ReactMethod
  public synchronized void start(Promise promise) {
    try {
      release();
      Visualizer v = new Visualizer(0); // session 0 is everything the phone is playing
      v.setEnabled(false);
      v.setCaptureSize(Math.min(1024, Visualizer.getCaptureSizeRange()[1]));
      v.setDataCaptureListener(new Visualizer.OnDataCaptureListener() {
        @Override
        public void onWaveFormDataCapture(Visualizer source, byte[] data, int rate) {}

        @Override
        public void onFftDataCapture(Visualizer source, byte[] fft, int rate) {
          send(fft);
        }
      }, Math.min(20000, Visualizer.getMaxCaptureRate()), false, true);
      v.setEnabled(true);
      visualizer = v;
      promise.resolve(null);
    } catch (Exception e) {
      release();
      promise.reject("audio", "This phone did not let Scored read its sound output.", e);
    }
  }

  @ReactMethod
  public synchronized void stop() {
    release();
  }

  /** The FFT comes as real and imaginary pairs; each band covers twice as many of them as the one below. */
  private void send(byte[] fft) {
    ReactApplicationContext context = getReactApplicationContext();
    if (!context.hasActiveReactInstance()) return;
    WritableArray levels = Arguments.createArray();
    int bins = fft.length / 2;
    int from = 1;
    int width = 2;
    for (int b = 0; b < BANDS; b++) {
      int to = b == BANDS - 1 ? bins : Math.min(bins, from + width);
      double sum = 0;
      for (int i = from; i < to; i++) sum += Math.hypot(fft[2 * i], fft[2 * i + 1]);
      double mean = to > from ? sum / (to - from) : 0;
      // decibel-like curve, so quiet high bands still move
      levels.pushDouble(Math.min(1, Math.log10(1 + mean) / Math.log10(65)));
      from = to;
      width *= 2;
    }
    context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class).emit("ScoredAudio", levels);
  }

  private void release() {
    if (visualizer == null) return;
    try {
      visualizer.setEnabled(false);
      visualizer.release();
    } catch (Exception ignored) {
    }
    visualizer = null;
  }

  @Override
  public synchronized void invalidate() {
    release();
    super.invalidate();
  }

  @ReactMethod
  public void hasCoverAccess(Promise promise) {
    Context context = getReactApplicationContext();
    String enabled = Settings.Secure.getString(context.getContentResolver(), "enabled_notification_listeners");
    String mine = new ComponentName(context, ScoredListener.class).flattenToString();
    promise.resolve(enabled != null && enabled.contains(mine));
  }

  @ReactMethod
  public void openCoverAccess() {
    Intent intent = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    getReactApplicationContext().startActivity(intent);
  }

  /** Whether something is playing, and the strongest colour of its cover. Resolves null without access. */
  @ReactMethod
  public void nowPlaying(Promise promise) {
    try {
      Context context = getReactApplicationContext();
      MediaSessionManager manager = (MediaSessionManager) context.getSystemService(Context.MEDIA_SESSION_SERVICE);
      MediaController current = null;
      for (MediaController c : manager.getActiveSessions(new ComponentName(context, ScoredListener.class))) {
        PlaybackState state = c.getPlaybackState();
        if (state != null && state.getState() == PlaybackState.STATE_PLAYING) {
          current = c;
          break;
        }
      }
      WritableMap out = Arguments.createMap();
      out.putBoolean("playing", current != null);
      MediaMetadata data = current == null ? null : current.getMetadata();
      if (data != null) {
        Bitmap art = data.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART);
        if (art == null) art = data.getBitmap(MediaMetadata.METADATA_KEY_ART);
        if (art == null) art = data.getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON);
        if (art != null) out.putString("color", strongest(art));
      }
      promise.resolve(out);
    } catch (Exception e) {
      promise.resolve(null);
    }
  }

  /** Colours are sorted into 24 hues, favouring rich and bright pixels; the heaviest group is averaged. */
  private static String strongest(Bitmap source) {
    Bitmap art = source.getConfig() == Bitmap.Config.HARDWARE ? source.copy(Bitmap.Config.ARGB_8888, false) : source;
    Bitmap small = Bitmap.createScaledBitmap(art, 32, 32, true);
    double[][] groups = new double[24][4];
    double[] all = new double[4];
    float[] hsv = new float[3];
    for (int x = 0; x < 32; x++) {
      for (int y = 0; y < 32; y++) {
        int p = small.getPixel(x, y);
        Color.colorToHSV(p, hsv);
        add(all, p, 1);
        double weight = hsv[1] * hsv[1] * hsv[2];
        if (weight > 0.05) add(groups[(int) (hsv[0] / 15) % 24], p, weight);
      }
    }
    double[] best = all;
    double most = 12; // a nearly grey cover keeps its average
    for (double[] g : groups) {
      if (g[3] > most) {
        most = g[3];
        best = g;
      }
    }
    return String.format("#%02X%02X%02X", (int) (best[0] / best[3]), (int) (best[1] / best[3]), (int) (best[2] / best[3]));
  }

  private static void add(double[] sum, int pixel, double weight) {
    sum[0] += Color.red(pixel) * weight;
    sum[1] += Color.green(pixel) * weight;
    sum[2] += Color.blue(pixel) * weight;
    sum[3] += weight;
  }

  // required by React Native's event emitter
  @ReactMethod
  public void addListener(String name) {}

  @ReactMethod
  public void removeListeners(double count) {}
}
