import * as SecureStore from 'expo-secure-store';
import * as FileSystem from 'expo-file-system';

const CACHE_FILE = `${FileSystem.documentDirectory}digital_offline_cache.json`;

export async function setSecureItem(key: string, value: string): Promise<void> {
  await SecureStore.setItemAsync(key, value);
}

export async function getSecureItem(key: string): Promise<string | null> {
  return SecureStore.getItemAsync(key);
}

export async function deleteSecureItem(key: string): Promise<void> {
  await SecureStore.deleteItemAsync(key);
}

export interface OfflinePayload {
  drafts: Record<string, string>;
  pendingMessages: Array<{
    clientMessageId: string;
    conversationId: string;
    body: string;
    type: string;
    createdAt: string;
  }>;
  cachedConversations: any[];
}

export async function loadOfflineCache(): Promise<OfflinePayload> {
  try {
    const info = await FileSystem.getInfoAsync(CACHE_FILE);
    if (!info.exists) return { drafts: {}, pendingMessages: [], cachedConversations: [] };
    const raw = await FileSystem.readAsStringAsync(CACHE_FILE);
    return JSON.parse(raw);
  } catch {
    return { drafts: {}, pendingMessages: [], cachedConversations: [] };
  }
}

export async function saveOfflineCache(payload: OfflinePayload): Promise<void> {
  try {
    await FileSystem.writeAsStringAsync(CACHE_FILE, JSON.stringify(payload));
  } catch {
    // Non-fatal offline cache write error
  }
}
