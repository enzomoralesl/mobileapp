import { reachableUrl } from '@/api/config';
import type { AppNotification } from '@/api/types';
import { extractToken } from '@/components/token-screen';
import { agoText, fromWallClock, maskBirthDate, parseBirthDate, periodText, toWallClock } from '@/lib/dates';
import { notificationHref, storageKey } from '@/lib/links';
import { parseMoney, priceText, splitMentions } from '@/lib/text';
import { timeZoneAt } from '@/lib/timezone';

test('período aparece no fuso da festa', () => {
  expect(periodText('2027-01-02T01:00:00Z', '2027-01-02T09:00:00Z', 'America/Sao_Paulo')).toBe('sex, 1 de jan, das 22h às 6h');
  expect(periodText('2027-01-02T01:30:00Z', '2027-01-03T09:00:00Z', 'America/Manaus')).toBe('sex, 1 de jan, 21h30, até dom, 3 de jan, 5h');
});

test('tempo decorrido', () => {
  const now = new Date('2027-01-10T12:00:00Z');
  expect(agoText('2027-01-10T11:59:40Z', now)).toBe('agora');
  expect(agoText('2027-01-10T09:00:00Z', now)).toBe('3 h');
  expect(agoText('2027-01-08T11:00:00Z', now)).toBe('2 d');
});

test('data de nascimento', () => {
  expect(maskBirthDate('12041996')).toBe('12/04/1996');
  expect(parseBirthDate('12/04/1996')).toBe('1996-04-12');
  expect(parseBirthDate('31/02/2000')).toBeNull();
  expect(parseBirthDate('1/2/2000')).toBeNull();
});

test('preço desconhecido nunca vira gratuito', () => {
  const p = { priceMin: null, priceMax: null, currency: 'BRL' };
  expect(priceText({ ...p, pricing: 'UNKNOWN' })).toBe('Preço não informado');
  expect(priceText({ ...p, pricing: 'FREE' })).toBe('Gratuita');
  expect(priceText({ ...p, pricing: 'PAID', priceMin: 40, priceMax: 90.5 })).toBe('R$ 40 a R$ 90,50');
});

test.each([['40', 40], ['40,50', 40.5], ['1.200,00', 1200], ['1.200', 1200], ['40.5', 40.5], ['abc', undefined], ['', undefined]])('valor %s', (text, value) => {
  expect(parseMoney(text)).toBe(value);
});

test('só vira link a menção que a API reconheceu', () => {
  expect(splitMentions('Oi @Ana. e @bia, joao@ana.com', [{ handle: 'ana', username: 'ana.nova' }])).toEqual([
    { text: 'Oi ' }, { text: '@Ana', username: 'ana.nova' }, { text: '. e @bia, joao@ana.com' },
  ]);
});

test('troca só o localhost das URLs de imagem', () => {
  expect(reachableUrl('http://localhost:8080/files/a.jpg', 'http://10.0.0.5:8080')).toBe('http://10.0.0.5:8080/files/a.jpg');
  expect(reachableUrl('https://cdn.com/a.jpg', 'http://10.0.0.5:8080')).toBe('https://cdn.com/a.jpg');
});

test('chave do storage e token do e-mail', () => {
  expect(storageKey('http://h:1/files/public/party/u/1.jpg')).toBe('public/party/u/1.jpg');
  expect(storageKey('https://s1.ticketm.net/x.jpg')).toBeNull();
  expect(extractToken('http://localhost:3000/verify-email?token=abc%2D1')).toBe('abc-1');
  expect(extractToken(' abc ')).toBe('abc');
});

test('aviso de festa removida não abre nada', () => {
  const n = { type: 'PARTY_REMOVED', partyId: null, actor: null, targetId: null } as AppNotification;
  expect(notificationHref(n)).toBeNull();
  expect(notificationHref({ ...n, type: 'PARTY_CANCELLED', partyId: 'p' })).toBe('/party/p');
});

test('aviso de resposta abre a conversa, seja da festa ou de um post', () => {
  const n = { type: 'COMMENT_REPLY', partyId: 'p', actor: null, targetId: 'c' } as AppNotification;
  expect(notificationHref(n)).toBe('/comment/c');
});

test('data escolhida vale no relógio do lugar da festa', () => {
  const wall = new Date(2027, 0, 8, 22, 0);
  expect(fromWallClock(wall, 'America/Manaus').toISOString()).toBe('2027-01-09T02:00:00.000Z');
  expect(fromWallClock(wall, 'America/Sao_Paulo').toISOString()).toBe('2027-01-09T01:00:00.000Z');
  // Nova York em horário de verão: a diferença é de 4 horas, não de 5.
  expect(fromWallClock(new Date(2027, 6, 8, 22, 0), 'America/New_York').toISOString()).toBe('2027-07-09T02:00:00.000Z');
  expect(toWallClock(new Date('2027-01-09T02:00:00Z'), 'America/Manaus').getTime()).toBe(wall.getTime());
});

test('fuso sai do ponto no mapa', () => {
  expect(timeZoneAt({ latitude: -3.1, longitude: -60.02 })).toBe('America/Manaus');
  expect(timeZoneAt({ latitude: -23.55, longitude: -46.63 })).toBe('America/Sao_Paulo');
  expect(timeZoneAt(null)).toBeNull();
});
