const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export type DateParts = {
  year: number; month: number; day: number; weekday: number; hour: number; minute: number;
};

/** Partes da data no fuso informado; sem fuso (ou com um que o aparelho não conhece), no fuso do aparelho. */
export function dateParts(date: Date, timeZone?: string): DateParts {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
      }).formatToParts(date);
      const read = (type: string) => Number(parts.find((p) => p.type === type)?.value);
      const [year, month, day] = [read('year'), read('month') - 1, read('day')];
      return {
        year, month, day, hour: read('hour') % 24, minute: read('minute'),
        weekday: new Date(Date.UTC(year, month, day)).getUTCDay(),
      };
    } catch {
      // cai no fuso do aparelho
    }
  }
  return {
    year: date.getFullYear(), month: date.getMonth(), day: date.getDate(), weekday: date.getDay(),
    hour: date.getHours(), minute: date.getMinutes(),
  };
}

/** Fuso do aparelho. */
export const deviceTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * Os seletores de data só trabalham no fuso do aparelho. Para escolher "22h em Manaus", o campo guarda uma data
 * local com os números do relógio de lá; `fromWallClock` devolve o instante verdadeiro.
 */
export function toWallClock(instant: Date, timeZone: string): Date {
  const p = dateParts(instant, timeZone);
  return new Date(p.year, p.month, p.day, p.hour, p.minute);
}

export function fromWallClock(wall: Date, timeZone: string): Date {
  const target = Date.UTC(wall.getFullYear(), wall.getMonth(), wall.getDate(), wall.getHours(), wall.getMinutes());
  let instant = target;
  // Duas passadas: a primeira acha a diferença do fuso; a segunda corrige perto da troca de horário de verão.
  for (let i = 0; i < 2; i++) {
    const p = dateParts(new Date(instant), timeZone);
    instant += target - Date.UTC(p.year, p.month, p.day, p.hour, p.minute);
  }
  return new Date(instant);
}

const pad = (n: number) => String(n).padStart(2, '0');

export const weekdayName = (p: DateParts) => WEEKDAYS[p.weekday];
export const monthName = (p: DateParts) => MONTHS[p.month];
export const timeText = (p: DateParts) => `${p.hour}h${p.minute ? pad(p.minute) : ''}`;

/** "sex, 2 de jan, 22h" */
export function dateTimeText(iso: string, timeZone?: string): string {
  const p = dateParts(new Date(iso), timeZone);
  return `${weekdayName(p)}, ${p.day} de ${monthName(p)}, ${timeText(p)}`;
}

/** "sex, 2 de jan, das 22h às 6h" */
export function periodText(startIso: string, endIso: string, timeZone?: string): string {
  const start = dateParts(new Date(startIso), timeZone);
  const end = dateParts(new Date(endIso), timeZone);
  const hours = (new Date(endIso).getTime() - new Date(startIso).getTime()) / 3_600_000;
  const day = `${weekdayName(start)}, ${start.day} de ${monthName(start)}`;
  if (hours < 24) return `${day}, das ${timeText(start)} às ${timeText(end)}`;
  return `${day}, ${timeText(start)}, até ${weekdayName(end)}, ${end.day} de ${monthName(end)}, ${timeText(end)}`;
}

/** "agora", "5 min", "3 h", "2 d" ou a data, para listas de atividade. */
export function agoText(iso: string, now: Date = new Date()): string {
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return 'agora';
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h`;
  if (minutes < 7 * 24 * 60) return `${Math.floor(minutes / (24 * 60))} d`;
  const p = dateParts(new Date(iso));
  return p.year === now.getFullYear() ? `${p.day} de ${monthName(p)}` : `${p.day} de ${monthName(p)} de ${p.year}`;
}

/** Máscara de digitação DD/MM/AAAA. */
export function maskBirthDate(text: string): string {
  const d = text.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
}

/** "12/04/1996" → "1996-04-12"; null se a data não existe. */
export function parseBirthDate(text: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!m) return null;
  const [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  const exists = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return exists && year >= 1900 ? `${m[3]}-${m[2]}-${m[1]}` : null;
}
