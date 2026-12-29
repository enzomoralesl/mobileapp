import * as SecureStore from 'expo-secure-store';

import type { SessionStore, StoredSession } from './client';

const KEY = 'findparty.session';

/** Tokens no Keychain (iOS) ou no Keystore (Android), nunca em armazenamento comum. */
export const sessionStore: SessionStore = {
  async load() {
    try {
      const raw = await SecureStore.getItemAsync(KEY);
      return raw ? (JSON.parse(raw) as StoredSession) : null;
    } catch {
      return null; // chave ilegível (por exemplo, backup restaurado em outro aparelho): entrar de novo
    }
  },
  save: (session) => SecureStore.setItemAsync(KEY, JSON.stringify(session)),
  clear: () => SecureStore.deleteItemAsync(KEY),
};
