/** Optional click sound for the unlock, with a mute setting saved on the device. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useState } from 'react';

const MUTE_KEY = 'lim.muted';

export function useClickSound() {
  const player = useAudioPlayer(require('../../assets/sounds/click.wav'));
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(MUTE_KEY).then((v) => setMuted(v === '1'));
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      AsyncStorage.setItem(MUTE_KEY, m ? '0' : '1');
      return !m;
    });
  }, []);

  const play = useCallback(() => {
    if (muted) return;
    try {
      player.seekTo(0);
      player.play();
    } catch {
      // sound is optional; never block the reveal
    }
  }, [muted, player]);

  return { muted, toggleMute, play };
}
