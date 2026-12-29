import type { SessionStore, StoredSession } from './client';

const KEY = 'findparty.session';

/** A versão web só serve para desenvolver e testar no navegador; a sessão dura enquanto a aba estiver aberta. */
export const sessionStore: SessionStore = {
  async load() {
    if (typeof window === 'undefined') return null;
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  },
  async save(session) {
    window.sessionStorage.setItem(KEY, JSON.stringify(session));
  },
  async clear() {
    window.sessionStorage.removeItem(KEY);
  },
};
