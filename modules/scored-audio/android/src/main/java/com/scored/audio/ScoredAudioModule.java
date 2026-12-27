package com.scored.audio;

import android.media.audiofx.Visualizer;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableArray;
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

  // required by React Native's event emitter
  @ReactMethod
  public void addListener(String name) {}

  @ReactMethod
  public void removeListeners(double count) {}
}
