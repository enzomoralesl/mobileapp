import { ApiClient, ApiError, toQueryString, type SessionStore, type StoredSession } from '@/api/client';

const NOW = 1_000_000;
const tokens = (n: number) => ({ accessToken: `a${n}`, refreshToken: `r${n}`, tokenType: 'Bearer', expiresIn: 900, refreshExpiresIn: 9999 });
const reply = (status: number, body: unknown = null, headers: Record<string, string> = {}) => ({
  ok: status < 300, status, headers: { get: (k: string) => headers[k] ?? null },
  json: async () => body, text: async () => (body === null ? '' : JSON.stringify(body)),
});
const unauthorized = (code = 'unauthorized') => reply(401, { code, detail: 'não' });

function setup(session: Partial<StoredSession> | null = {}) {
  let saved: StoredSession | null = session && { accessToken: 'a1', refreshToken: 'r1', expiresAt: NOW + 600_000, ...session };
  const store: SessionStore = {
    load: async () => saved, save: async (s) => void (saved = s), clear: async () => void (saved = null),
  };
  const fetchMock = jest.fn();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  const client = new ApiClient('http://api', store, () => NOW);
  const sentTokens = () => fetchMock.mock.calls.map(([url, init]) => `${url.replace('http://api', '')} ${init.headers.Authorization ?? '-'}`);
  return { client, fetchMock, saved: () => saved, sentTokens };
}

test('requisições simultâneas com token vencido fazem uma única renovação', async () => {
  const { client, fetchMock, sentTokens } = setup({ expiresAt: NOW });
  fetchMock.mockImplementation(async (url: string) => (url.endsWith('/auth/refresh') ? reply(200, tokens(2)) : reply(200, {})));
  await client.restore();
  await Promise.all([client.get('/x'), client.get('/y'), client.get('/z')]);
  expect(sentTokens()).toEqual(['/auth/refresh -', '/x Bearer a2', '/y Bearer a2', '/z Bearer a2']);
});

test('token-stale renova, repete a requisição e avisa que o papel mudou', async () => {
  const { client, fetchMock, saved } = setup();
  const stale = jest.fn();
  client.onStaleRole(stale);
  fetchMock.mockResolvedValueOnce(unauthorized('token-stale')).mockResolvedValueOnce(reply(200, tokens(2))).mockResolvedValueOnce(reply(200, { ok: 1 }));
  await client.restore();
  await expect(client.post('/parties', {})).resolves.toEqual({ ok: 1 });
  expect(stale).toHaveBeenCalledTimes(1);
  expect(saved()?.refreshToken).toBe('r2');
});

test('refresh recusado encerra a sessão, e uma leitura pública ainda responde sem token', async () => {
  const { client, fetchMock, saved, sentTokens } = setup();
  const changed = jest.fn();
  client.onSessionChange(changed);
  fetchMock.mockResolvedValueOnce(unauthorized()).mockResolvedValueOnce(unauthorized('invalid-refresh-token')).mockResolvedValueOnce(reply(200, []));
  await client.restore();
  await expect(client.get('/genres')).resolves.toEqual([]);
  expect(changed).toHaveBeenCalledWith(false);
  expect(saved()).toBeNull();
  expect(sentTokens().at(-1)).toBe('/genres -');
});

test.each([['sem rede', null], ['limite de requisições', 429], ['erro do servidor', 503]])('%s na renovação não desloga', async (_, status) => {
  const { client, fetchMock, saved } = setup({ expiresAt: NOW });
  if (status) fetchMock.mockResolvedValue(reply(status));
  else fetchMock.mockRejectedValue(new TypeError('offline'));
  await client.restore();
  await expect(client.get('/users/me')).rejects.toBeInstanceOf(ApiError);
  expect(saved()?.refreshToken).toBe('r1');
});

test('erro da API traz código, mensagem, campos e tempo de espera', async () => {
  const { client, fetchMock } = setup(null);
  fetchMock.mockResolvedValue(reply(400, { code: 'validation-error', detail: 'Inválido', errors: [{ field: 'name', message: 'vazio' }] }, { 'Retry-After': '30' }));
  await expect(client.postAnonymous('/auth/register', {})).rejects.toMatchObject({
    status: 400, code: 'validation-error', message: 'Inválido', fields: [{ field: 'name', message: 'vazio' }], retryAfter: 30,
  });
});

test('sair limpa a sessão mesmo sem rede', async () => {
  const { client, fetchMock, saved } = setup();
  fetchMock.mockRejectedValue(new TypeError('offline'));
  await client.restore();
  await client.signOut();
  expect(saved()).toBeNull();
});

test('query string ignora vazios, repete listas e codifica acentos', () => {
  expect(toQueryString({ city: 'São Paulo', q: '', genres: ['techno', 'house'], page: 0, free: undefined })).toBe('?city=S%C3%A3o%20Paulo&genres=techno&genres=house&page=0');
});
