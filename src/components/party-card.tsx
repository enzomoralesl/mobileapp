import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { reachableUrl } from '@/api/config';
import type { PartySummary } from '@/api/types';
import { dateParts, monthName, timeText, weekdayName } from '@/lib/dates';
import { plural, priceText, STATUS_LABEL } from '@/lib/text';

import { DISPLAY_FONT, posterInk, radius, space, useTheme } from './theme';
import { Icon, styles, Txt } from './ui';

/** Data impressa como num cartaz: dia da semana, número grande e mês. */
export function DateStamp({ iso, timeZone, large }: { iso: string; timeZone?: string; large?: boolean }) {
  const t = useTheme();
  const p = dateParts(new Date(iso), timeZone);
  const scale = large ? 1.35 : 1;
  const small = { fontFamily: DISPLAY_FONT, fontSize: 13 * scale, lineHeight: 19 * scale, color: t.onBrand };
  return (
    <View
      accessible accessibilityLabel={`${weekdayName(p)}, ${p.day} de ${monthName(p)}`}
      style={[local.stamp, { backgroundColor: t.brand, width: 54 * scale }]}>
      <Text style={small}>{weekdayName(p).toUpperCase()}</Text>
      <Text style={{ fontFamily: DISPLAY_FONT, fontSize: 27 * scale, lineHeight: 34 * scale, color: t.onBrand }}>{p.day}</Text>
      <Text style={small}>{monthName(p).toUpperCase()}</Text>
    </View>
  );
}

/** Capa da festa; sem imagem, vira um cartaz com o próprio título. */
export function Cover({ id, title, url, height }: { id: string; title: string; url: string | null; height: number }) {
  const t = useTheme();
  if (url) {
    return <Image source={reachableUrl(url)} style={{ height, backgroundColor: t.sunken }} contentFit="cover" transition={150} />;
  }
  const poster = posterInk(id);
  return (
    <View aria-hidden style={[local.poster, { height, backgroundColor: poster.paper }]}>
      <Text numberOfLines={3} style={[local.posterText, { color: poster.ink }]}>{title.toUpperCase()}</Text>
    </View>
  );
}

export function StatusTag({ status }: { status: PartySummary['status'] }) {
  const t = useTheme();
  if (status === 'PUBLICADA') return null;
  const bad = status === 'CANCELADA' || status === 'REMOVIDA' || status === 'SUSPENSA';
  return (
    <View style={[local.tag, { backgroundColor: bad ? t.badBg : t.warnBg }]}>
      <Txt v="label" color={bad ? 'bad' : 'warn'}>{STATUS_LABEL[status]}</Txt>
    </View>
  );
}

export function PartyCard({ party, wide }: { party: PartySummary; wide?: boolean }) {
  const t = useTheme();
  const [now] = useState(() => Date.now());
  const upcoming = party.status === 'ADIADA' || (party.status === 'PUBLICADA' && new Date(party.endsAt).getTime() > now);
  const live = party.status === 'PUBLICADA' && new Date(party.startsAt).getTime() <= now && new Date(party.endsAt).getTime() > now;
  const place = party.distanceKm === null
    ? `${party.venueName}, ${party.city}`
    : `${party.venueName}, a ${party.distanceKm.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;
  return (
    <Pressable
      accessibilityRole="link" onPress={() => router.push(`/party/${party.id}`)}
      style={({ pressed }) => [local.card, { backgroundColor: t.surface, opacity: pressed ? 0.85 : 1 }, wide && local.wide]}>
      <Cover id={party.id} title={party.title} url={party.coverImageUrl} height={wide ? 150 : 170} />
      <View style={local.body}>
        <DateStamp iso={party.startsAt} timeZone={party.timezone} />
        <View style={[styles.flex, { gap: 2 }]}>
          <StatusTag status={party.status} />
          <Txt v="title" numberOfLines={2}>{party.title}</Txt>
          <Txt v="small" color="muted" numberOfLines={1}>
            {live ? 'Acontecendo agora' : timeText(dateParts(new Date(party.startsAt), party.timezone))}, {place}
          </Txt>
          <View style={[styles.wrap, { columnGap: space.md, rowGap: 2 }]}>
            <Txt v="label">{priceText(party)}</Txt>
            {party.goingCount > 0 && upcoming && <Txt v="small" color="muted">{plural(party.goingCount, 'vai', 'vão')}</Txt>}
            {party.ratingAverage !== null && (
              <View style={[styles.inline, { gap: 3 }]}>
                <Icon name="star" size={13} color="muted" />
                <Txt v="small" color="muted">{party.ratingAverage.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}</Txt>
              </View>
            )}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const local = StyleSheet.create({
  card: { borderRadius: radius.md, overflow: 'hidden' },
  wide: { width: 290 },
  body: { flexDirection: 'row', gap: space.md, padding: space.md },
  stamp: { alignSelf: 'flex-start', alignItems: 'center', borderRadius: radius.sm, paddingVertical: 4 },
  poster: { justifyContent: 'flex-end', padding: space.lg },
  posterText: { fontFamily: DISPLAY_FONT, fontSize: 38, lineHeight: 48 },
  tag: { alignSelf: 'flex-start', borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: 2 },
});
