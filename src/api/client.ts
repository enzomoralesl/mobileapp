import { API_URL } from './config';
import type { Tokens } from './types';

export type FieldError = { field: string; message: string };

/** Erro da API (RFC 9457) já com o `code` que o backend usa para identificar a regra violada. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: FieldError[] = [],
    readonly retryAfter: number | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export type StoredSession = { accessToken: string; refreshToken: string; expiresAt: number };

export type SessionStore = {
  load(): Promise<StoredSession | null>;
  save(session: StoredSession): Promise<void>;
  clear(): Promise<void>;
};

type Query = Record<string, string | number | boolean | string[] | null | undefined>;
type RequestOptions = { query?: Query; body?: unknown; auth?: boolean };

/** Renova um pouco antes de vencer, para a requisição não chegar com o token no limite. */
const EXPIRY_MARGIN_MS = 30_000;

export function toQueryString(query: Query = {}): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === '') continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(item))}`);
    }
  }
  return parts.length ? `?${parts.join('&')}` : '';
}

/**
 * Cliente HTTP com sessão. O refresh token do backend é de uso único e reapresentá-lo derruba a sessão inteira,
 * então todas as requisições simultâneas esperam a mesma renovação (`refreshing`).
 */
export class ApiClient {
  private session: StoredSession | null = null;
  private refreshing: Promise<boolean> | null = null;
  private sessionListener: (signedIn: boolean) => void = () => {};
  private staleRoleListener: () => void = () => {};

  constructor(
    private readonly baseUrl: string,
    private readonly store: SessionStore,
    private readonly now: () => number = Date.now,
  ) {}

  onSessionChange(listener: (signedIn: boolean) => void) {
    this.sessionListener = listener;
  }

  /** O papel do usuário mudou no servidor (401 token-stale); o perfil em cache precisa ser relido. */
  onStaleRole(listener: () => void) {
    this.staleRoleListener = listener;
  }

  async restore(): Promise<boolean> {
    this.session = await this.store.load();
    return this.session !== null;
  }

  async signIn(tokens: Tokens): Promise<void> {
    await this.setTokens(tokens);
    this.sessionListener(true);
  }

  async signOut(): Promise<void> {
    const refreshToken = this.session?.refreshToken;
    if (refreshToken) {
      // Sair precisa funcionar mesmo sem rede; o servidor é avisado quando dá.
      await this.request('POST', '/auth/logout', { body: { refreshToken } }).catch(() => undefined);
    }
    await this.dropSession();
  }

  async dropSession(): Promise<void> {
    this.session = null;
    await this.store.clear();
    this.sessionListener(false);
  }

  get<T>(path: string, query?: Query) {
    return this.request<T>('GET', path, { query });
  }
  post<T = void>(path: string, body?: unknown) {
    return this.request<T>('POST', path, { body });
  }
  put<T = void>(path: string, body?: unknown) {
    return this.request<T>('PUT', path, { body });
  }
  patch<T = void>(path: string, body?: unknown) {
    return this.request<T>('PATCH', path, { body });
  }
  delete<T = void>(path: string, body?: unknown) {
    return this.request<T>('DELETE', path, { body });
  }
  /** Recursos que se ligam com PUT e desligam com DELETE (curtir, favoritar, seguir). */
  toggle<T = void>(path: string, on: boolean) {
    return this.request<T>(on ? 'PUT' : 'DELETE', path, {});
  }
  /** Rotas públicas de conta: um token vencido no cabeçalho faria até elas responderem 401. */
  postAnonymous<T = void>(path: string, body: unknown) {
    return this.request<T>('POST', path, { body, auth: false });
  }

  private async request<T>(method: string, path: string, options: RequestOptions): Promise<T> {
    const auth = options.auth !== false;
    if (auth && this.session && this.session.expiresAt - EXPIRY_MARGIN_MS <= this.now()) {
      await this.refresh();
    }
    const usedToken = auth ? this.session?.accessToken : undefined;
    let response = await this.send(method, path, options, usedToken);
    if (response.status === 401 && usedToken) {
      const error = await toApiError(response);
      // Outra requisição pode ter renovado enquanto esta estava no ar; nesse caso basta repetir.
      const alreadyRenewed = this.session !== null && this.session.accessToken !== usedToken;
      if (!alreadyRenewed) await this.refresh();
      if (error.code === 'token-stale') this.staleRoleListener();
      if (!this.session && method !== 'GET') throw error;
      // Sem sessão, uma rota pública de leitura ainda responde; uma privada devolve o 401 dela.
      response = await this.send(method, path, options, this.session?.accessToken);
    }
    if (!response.ok) throw await toApiError(response);
    if (response.status === 204 || response.status === 202) return undefined as T;
    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }

  private async send(method: string, path: string, options: RequestOptions, token?: string) {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    try {
      return await fetch(this.baseUrl + path + toQueryString(options.query), {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      });
    } catch {
      throw new ApiError(0, 'network', 'Sem conexão com o servidor. Confira a internet e tente de novo.');
    }
  }

  private refresh(): Promise<boolean> {
    this.refreshing ??= this.doRefresh().finally(() => {
      this.refreshing = null;
    });
    return this.refreshing;
  }

  private async doRefresh(): Promise<boolean> {
    if (!this.session) return false;
    const body = { refreshToken: this.session.refreshToken };
    const response = await this.send('POST', '/auth/refresh', { body });
    if (response.ok) {
      await this.setTokens((await response.json()) as Tokens);
      return true;
    }
    // Só o 401 diz que a sessão acabou. Limite de requisições ou erro do servidor não desloga ninguém.
    if (response.status !== 401) throw await toApiError(response);
    await this.dropSession();
    return false;
  }

  private async setTokens(tokens: Tokens) {
    this.session = {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: this.now() + tokens.expiresIn * 1000,
    };
    await this.store.save(this.session);
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  const problem = (await response.json().catch(() => null)) as {
    code?: string;
    detail?: string;
    errors?: FieldError[];
  } | null;
  const retryAfter = Number(response.headers.get('Retry-After')) || null;
  const fallback =
    response.status >= 500 ? 'O servidor teve um problema. Tente de novo em instantes.' : 'Não foi possível concluir.';
  return new ApiError(
    response.status,
    problem?.code ?? 'request-error',
    problem?.detail ?? fallback,
    problem?.errors ?? [],
    retryAfter,
  );
}

export function createClient(store: SessionStore) {
  return new ApiClient(API_URL, store);
}
