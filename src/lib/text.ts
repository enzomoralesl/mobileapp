import type {
  ActivityType, AgeRating, AppNotification, AttendanceVisibility, DecisionStatus, Mention, PartyStatus, PriceType,
  ReportReason, ReportTargetType, Role,
} from '@/api/types';

export const STATUS_LABEL: Record<PartyStatus, string> = {
  RASCUNHO: 'Rascunho', PUBLICADA: 'Publicada', ADIADA: 'Adiada', SUSPENSA: 'Suspensa',
  CANCELADA: 'Cancelada', ENCERRADA: 'Encerrada', REMOVIDA: 'Removida pela moderação',
};

export const AGE_LABEL: Record<AgeRating, string> = {
  LIVRE: 'Livre', CATORZE: '14 anos', DEZESSEIS: '16 anos', DEZOITO: '18 anos', NAO_INFORMADA: 'Idade não informada',
};

export const REASON_LABEL: Record<ReportReason, string> = {
  SPAM: 'Spam', OFFENSIVE: 'Conteúdo ofensivo', HARASSMENT: 'Assédio', FALSE_INFO: 'Informação falsa',
  INAPPROPRIATE: 'Conteúdo impróprio', SCAM: 'Golpe', OTHER: 'Outro motivo',
};

export const TARGET_LABEL: Record<ReportTargetType, string> = {
  PARTY: 'Festa', COMMENT: 'Comentário', POST: 'Post', RATING: 'Avaliação',
};

export const ROLE_LABEL: Record<Role, string> = { USER: 'Usuário', ORGANIZER: 'Organizador', ADMIN: 'Administrador' };

export const DECISION_LABEL: Record<DecisionStatus, string> = {
  PENDING: 'Em análise', APPROVED: 'Aprovado', REJECTED: 'Recusado', CANCELLED: 'Cancelado',
};

export const VISIBILITY_LABEL: Record<AttendanceVisibility, string> = {
  EVERYONE: 'Qualquer pessoa', FOLLOWERS: 'Só quem me segue', NOBODY: 'Ninguém',
};

export const ACTIVITY_TEXT: Record<ActivityType, string> = {
  PARTY_CREATED: 'publicou uma festa', PARTY_LIKED: 'curtiu', PARTY_RATED: 'avaliou',
  PARTY_COMMENTED: 'comentou em', POST_CREATED: 'fez um post sobre', ATTENDING: 'marcou que vai a',
};

export function plural(count: number, one: string, many: string): string {
  return `${count.toLocaleString('pt-BR')} ${count === 1 ? one : many}`;
}

function money(value: number, currency: string): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency', currency, minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).replace(/\u00a0/g, ' ');
}

/** Preço em três estados: uma festa importada sem preço nunca aparece como gratuita. */
export function priceText(p: { pricing: PriceType; priceMin: number | null; priceMax: number | null; currency: string }) {
  if (p.pricing === 'FREE') return 'Gratuita';
  if (p.pricing === 'UNKNOWN') return 'Preço não informado';
  if (p.priceMin !== null && p.priceMax !== null) {
    return p.priceMin === p.priceMax
      ? money(p.priceMin, p.currency)
      : `${money(p.priceMin, p.currency)} a ${money(p.priceMax, p.currency)}`;
  }
  if (p.priceMin !== null) return `A partir de ${money(p.priceMin, p.currency)}`;
  return p.priceMax !== null ? `Até ${money(p.priceMax, p.currency)}` : 'Preço não informado';
}

/** Aceita "40", "40,50" e "1.200,00"; undefined quando não é um valor. */
export function parseMoney(text: string): number | undefined {
  const clean = text.trim().replace(/^R\$\s*/, '');
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+([.,]\d{1,2})?$/.test(clean)) return undefined;
  const thousands = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(clean);
  return Number((thousands ? clean.replace(/\./g, '') : clean).replace(',', '.'));
}

export type TextPart = { text: string; username?: string };

/**
 * Separa o texto nos trechos @handle que o servidor reconheceu. Um @ que não está em `mentions` (pessoa
 * inexistente ou com bloqueio) continua sendo texto comum, sem nada que revele o motivo.
 */
export function splitMentions(text: string, mentions: Mention[]): TextPart[] {
  const byHandle = new Map(mentions.map((m) => [m.handle, m.username]));
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(/(^|[^\p{L}\p{N}.@_])@([A-Za-z0-9._]{3,})/gu)) {
    const handle = match[2].replace(/\.+$/, '');
    const username = byHandle.get(handle.toLowerCase());
    if (!username) continue;
    const start = match.index + match[1].length;
    if (start > last) parts.push({ text: text.slice(last, start) });
    parts.push({ text: `@${handle}`, username });
    last = start + handle.length + 1;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

/** Frase de cada aviso. Quem agiu pode vir vazio (conta que saiu, ação da importação ou da moderação). */
export function notificationText(n: Pick<AppNotification, 'type' | 'actor' | 'partyTitle'>): string {
  const who = n.actor?.name ?? 'Alguém';
  const party = n.partyTitle ?? 'uma festa';
  switch (n.type) {
    case 'NEW_FOLLOWER': return `${who} começou a seguir você`;
    case 'FOLLOW_REQUEST': return `${who} quer seguir você`;
    case 'FOLLOW_ACCEPTED': return `${who} aceitou seu pedido para seguir`;
    case 'COMMENT_REPLY': return `${who} respondeu ao seu comentário em ${party}`;
    case 'POST_COMMENT': return `${who} comentou no seu post sobre ${party}`;
    case 'COMMENT_MENTION': return `${who} mencionou você num comentário em ${party}`;
    case 'POST_MENTION': return `${who} mencionou você num post sobre ${party}`;
    case 'PARTY_RATED': return `${who} avaliou ${party}`;
    case 'RATING_EDITED': return `${who} mudou a avaliação de ${party}. Confira se sua resposta ainda vale`;
    case 'RATING_REPLY': return `O organizador respondeu à sua avaliação de ${party}`;
    case 'PARTY_CHANGED': return `${party} mudou de local`;
    case 'PARTY_RESCHEDULED': return `${party} tem nova data`;
    case 'PARTY_POSTPONED': return `${party} foi adiada`;
    case 'PARTY_CANCELLED': return `${party} foi cancelada`;
    case 'PARTY_SUSPENDED': return `${party} está suspensa`;
    case 'PARTY_RESUMED': return `${party} voltou a valer`;
    case 'PARTY_REMINDER': return `${party} está chegando`;
    case 'NEW_PARTY_AT_VENUE': return `Festa nova num local que você segue: ${party}`;
    case 'PARTY_REMOVED': return `${party} foi removida pela moderação`;
    case 'ORGANIZER_REQUEST_APPROVED': return 'Seu pedido foi aprovado. Você já pode publicar festas';
    case 'ORGANIZER_REQUEST_REJECTED': return 'Seu pedido para ser organizador foi recusado';
    case 'PARTY_CLAIM_APPROVED': return `Agora você organiza ${party}`;
    case 'PARTY_CLAIM_REJECTED': return `Seu pedido para organizar ${party} foi recusado`;
    default: return 'Você tem um aviso novo';
  }
}
