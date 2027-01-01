import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Modal, Platform, View } from 'react-native';
import { UpdateInfo, checkForUpdate, installUpdate } from '@/services/updater';
import { getState } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Press } from './Press';
import { T } from './Text';

/** Asks GitHub for a newer release each time the app is opened, and says so if there is one. */
export function UpdatePrompt() {
  const theme = useTheme();
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [status, setStatus] = useState('');
  const dismissed = useRef(0);
  const asked = useRef(0);

  const check = useCallback(() => {
    if (!getState().alerts.updates) return; // switched off in Settings > Notifications
    // returning to the app over and over must not use up GitHub's hourly allowance
    if (Date.now() - asked.current < 5 * 60000) return;
    asked.current = Date.now();
    checkForUpdate()
      .then((u) => u && u.build !== dismissed.current && setUpdate(u))
      .catch(() => {}); // offline: stay quiet, the next opening tries again
  }, []);

  useEffect(() => {
    const t = setTimeout(check, 2500); // after the opening animation
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      clearTimeout(t);
      sub.remove();
    };
  }, [check]);

  if (!update) return null;
  const close = () => {
    dismissed.current = update.build;
    setUpdate(null);
    setStatus('');
  };
  const busy = status.startsWith('Downloading');
  const install = () => {
    setStatus(Platform.OS === 'android' ? 'Downloading' : '');
    installUpdate(update, (p) => setStatus(`Downloading ${Math.round(p * 100)}%`))
      .then(() => setStatus(''))
      .catch((e) => setStatus(e?.message ?? 'Could not download. Try again.'));
  };

  return (
    <Modal transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', padding: 28 }}>
        <View style={{ backgroundColor: colors.sheet, borderRadius: 28, borderWidth: 1, borderColor: line(0.14), padding: 22, gap: 12 }}>
          <T k="title">Update available</T>
          <T k="body">
            Scored {update.tag} is ready.
            {Platform.OS === 'ios' ? ' Download the new IPA and install it the same way as before.' : ''}
          </T>
          {status ? <T k="caption">{status}</T> : null}
          <Press disabled={busy} onPress={install} style={{ backgroundColor: theme.accentFill, borderRadius: 999, paddingVertical: 14, alignItems: 'center', opacity: busy ? 0.6 : 1 }}>
            <T k="headline" style={{ color: '#fff', fontSize: 15 }}>{Platform.OS === 'ios' ? 'Get update' : 'Update now'}</T>
          </Press>
          <Press onPress={close} style={{ alignSelf: 'center', padding: 8 }}>
            <T k="caption">Later</T>
          </Press>
        </View>
      </View>
    </Modal>
  );
}
