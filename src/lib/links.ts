import { router, type Href } from 'expo-router';

import type { AppNotification } from '@/api/types';

/** Tela que cada aviso abre; null quando não há mais nada para abrir (festa removida, conta que saiu). */
export function notificationHref(n: AppNotification): Href | null {
  switch (n.type) {
    case 'FOLLOW_REQUEST':
      return '/me/follow-requests';
    case 'NEW_FOLLOWER':
    case 'FOLLOW_ACCEPTED':
      return n.actor ? `/user/${n.actor.username}` : null;
    case 'POST_COMMENT':
    case 'POST_MENTION':
      return n.targetId ? `/post/${n.targetId}` : null;
    case 'COMMENT_REPLY':
    case 'COMMENT_MENTION':
      return n.targetId && n.partyId ? `/comment/${n.targetId}?party=${n.partyId}` : null;
    case 'PARTY_RATED':
    case 'RATING_EDITED':
    case 'RATING_REPLY':
      return n.partyId ? `/party/${n.partyId}?tab=ratings` : null;
    case 'ORGANIZER_REQUEST_APPROVED':
      return '/me/parties';
    case 'ORGANIZER_REQUEST_REJECTED':
      return '/settings/organizer';
    default:
      return n.partyId ? `/party/${n.partyId}` : null;
  }
}

/** Chave do storage a partir da URL pública; null para imagem externa (festa importada). */
export function storageKey(url: string): string | null {
  const match = /\/(public\/(?:avatar|party|post|venue)\/[^?#]+)/.exec(url);
  return match ? decodeURIComponent(match[1]) : null;
}

/** Volta uma tela; numa tela aberta direto por um link não há para onde voltar, então vai para o início. */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
