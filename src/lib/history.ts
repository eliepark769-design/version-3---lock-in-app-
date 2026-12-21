/** Past scans, kept only on this device. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Result } from './scoring';

const KEY = 'lim.history.v1';
const MAX = 50;

export async function loadHistory(): Promise<Result[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Result[]) : [];
  } catch {
    return [];
  }
}

export async function addToHistory(r: Result): Promise<Result[]> {
  const list = [r, ...(await loadHistory()).filter((x) => x.id !== r.id)].slice(0, MAX);
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
  return list;
}

export async function clearHistory() {
  await AsyncStorage.removeItem(KEY);
}
