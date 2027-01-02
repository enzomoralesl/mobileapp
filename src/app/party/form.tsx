import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api';
import type { AgeRating, Party, PartyInput, PriceType } from '@/api/types';
import { DateField } from '@/components/date-field';
import { ImageField } from '@/components/image-picker';
import { useOverlay } from '@/components/overlay';
import { EMPTY_PLACE, PlaceFields, placeErrors, placePoint, type Place } from '@/components/place-fields';
import { Button, Chip, Choice, ErrorView, Field, Loading, Notice, Row, Screen, styles, Txt } from '@/components/ui';
import { VenuePicker } from '@/components/venue-picker';
import { deviceTimeZone, fromWallClock, toWallClock } from '@/lib/dates';
import { useSubmit } from '@/lib/form';
import { goBack, storageKey } from '@/lib/links';
import type { Point } from '@/lib/location';
import { AGE_LABEL, parseMoney } from '@/lib/text';
import { timeZoneAt } from '@/lib/timezone';
import { uploadPending, type FormImage } from '@/lib/upload';

const HOUR = 3_600_000;

export default function PartyFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const party = useQuery({ queryKey: ['party', id], queryFn: () => api.parties.get(id!), enabled: !!id });
  if (id && party.isLoading) return <Loading />;
  if (id && !party.data) return <Screen><ErrorView error={party.error} onRetry={party.refetch} /></Screen>;
  return <PartyForm party={party.data} />;
}

function defaultStart(): Date {
  const date = new Date(Date.now() + 7 * 24 * HOUR);
  date.setHours(22, 0, 0, 0);
  return date;
}

const samePlace = (a: Place, b: Place) => (Object.keys(a) as (keyof Place)[]).every((k) => a[k].trim() === b[k].trim());

function PartyForm({ party }: { party?: Party }) {
  const queryClient = useQueryClient();
  const overlay = useOverlay();
  const { busy, errors, submit } = useSubmit();
  const genreList = useQuery({ queryKey: ['genres'], queryFn: api.parties.genres, staleTime: Infinity });

  const [title, setTitle] = useState(party?.title ?? '');
  const [description, setDescription] = useState(party?.description ?? '');
  // As datas digitadas são as do relógio do lugar da festa; viram um instante só depois que o lugar é conhecido.
  const [startsWall, setStartsWall] = useState(() => (party ? toWallClock(new Date(party.startsAt), party.timezone) : defaultStart()));
  const [endsWall, setEndsWall] = useState(() => (party ? toWallClock(new Date(party.endsAt), party.timezone) : new Date(defaultStart().getTime() + 6 * HOUR)));
  const [venue, setVenue] = useState<{ id: string; name: string; point: Point } | null>(party?.venue.id ? { id: party.venue.id, name: party.venue.name, point: party.venue } : null);
  const [initialPlace] = useState<Place>(party && !party.venue.id ? {
    name: party.venue.name, address: party.venue.address ?? '', city: party.venue.city,
    latitude: String(party.venue.latitude), longitude: String(party.venue.longitude),
  } : EMPTY_PLACE);
  const [place, setPlace] = useState(initialPlace);
  const [pricing, setPricing] = useState<PriceType | undefined>(party?.pricing);
  const [priceMin, setPriceMin] = useState(party?.priceMin?.toFixed(2).replace('.', ',') ?? '');
  const [priceMax, setPriceMax] = useState(party?.priceMax?.toFixed(2).replace('.', ',') ?? '');
  const [age, setAge] = useState<AgeRating | undefined>(party?.ageRating === 'NAO_INFORMADA' ? undefined : party?.ageRating);
  const [genres, setGenres] = useState<string[]>(party?.genres.map((g) => g.slug) ?? []);
  const [lineup, setLineup] = useState(party?.lineup.join('\n') ?? '');
  const [ticketUrl, setTicketUrl] = useState(party?.ticketUrl ?? '');
  // Imagens externas (festa importada) não têm chave; a API não as aceita de volta numa edição.
  const [initialImages] = useState<FormImage[]>(() => party?.imageUrls.map((uri) => ({ uri, key: storageKey(uri) })) ?? []);
  const [images, setImages] = useState(initialImages);
  const hasExternal = initialImages.some((i) => !i.key);

  const moveStart = (date: Date) => {
    setEndsWall(new Date(date.getTime() + Math.max(HOUR, endsWall.getTime() - startsWall.getTime())));
    setStartsWall(date);
  };
  const toggleGenre = (slug: string) =>
    setGenres((list) => (list.includes(slug) ? list.filter((g) => g !== slug) : list.length < 5 ? [...list, slug] : list));

  const min = parseMoney(priceMin);
  const max = parseMoney(priceMax);
  const badPrice = pricing === 'PAID' && (
    (priceMin.trim() !== '' && min === undefined) || (priceMax.trim() !== '' && max === undefined)
      ? 'Digite valores como 40 ou 40,50'
      : !(max ?? min) ? 'Digite o menor preço, o maior ou os dois' : min !== undefined && max !== undefined && min > max && 'O menor preço passou do maior'
  );
  const venueChanged = venue?.id !== (party?.venue.id ?? undefined);
  const placeChanged = !party || venueChanged || (!venue && !samePlace(place, initialPlace));
  const timezone = (placeChanged ? timeZoneAt(venue ? venue.point : placePoint(place)) : null) ?? party?.timezone ?? deviceTimeZone();
  const startsAt = fromWallClock(startsWall, timezone);
  const endsAt = fromWallClock(endsWall, timezone);
  const hours = (endsAt.getTime() - startsAt.getTime()) / HOUR;
  const datesChanged = !party || startsAt.getTime() !== new Date(party.startsAt).getTime() || endsAt.getTime() !== new Date(party.endsAt).getTime();
  const dateLocked = party?.status === 'ADIADA';

  const problems = {
    title: !title.trim() && 'Dê um nome para a festa',
    endsAt: hours <= 0 ? 'O fim precisa ser depois do começo' : hours > 72 && 'Uma festa pode durar no máximo 72 horas',
    ...(venue ? {} : placeErrors(place, 'venueName')),
    pricing: !pricing && 'Escolha uma opção', priceMin: badPrice, ageRating: !age && 'Escolha a classificação',
    genres: genres.length === 0 && 'Escolha pelo menos um estilo',
    ticketUrl: ticketUrl.trim() !== '' && !/^https:\/\/.+/.test(ticketUrl.trim()) && 'O link precisa começar com https://',
  };

  const save = (publish: boolean) => submit(async () => {
    const imagesChanged = images.length !== initialImages.length || images.some((image, i) => image !== initialImages[i]);
    const imageKeys = imagesChanged ? await uploadPending(images.filter((i) => i.key || !/^https?:/.test(i.uri)), 'PARTY_IMAGE') : undefined;
    const location: Partial<PartyInput> = venue
      ? (venueChanged ? { venueId: venue.id } : {})
      : !placeChanged
        ? {}
        : { venueName: place.name.trim(), address: place.address.trim(), city: place.city.trim(), ...placePoint(place)! };
    const body = {
      title: title.trim(), description: description.trim(),
      ...(datesChanged && !dateLocked ? { startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() } : {}),
      ...(timezone !== party?.timezone ? { timezone } : {}), ...location,
      // Com "paga", a API substitui os dois valores: o que ficou em branco é apagado.
      pricing: pricing!, ...(pricing === 'PAID' ? { priceMin: min, priceMax: max } : {}), ageRating: age!, genres,
      lineup: lineup.split('\n').map((n) => n.trim()).filter(Boolean),
      ticketUrl: ticketUrl.trim() || (party ? '' : undefined), // vazio apaga o link que existia
      imageKeys,
    };
    const saved = party
      ? await api.parties.update(party.id, body)
      : await api.parties.create({ ...(body as PartyInput), publish });
    queryClient.setQueryData(['party', saved.id], saved);
    for (const key of ['parties', 'me-list']) void queryClient.invalidateQueries({ queryKey: [key] });
    overlay.toast(party ? 'Festa atualizada' : publish ? 'Festa publicada' : 'Rascunho salvo');
    if (party) goBack();
    else router.replace(`/party/${saved.id}`);
  }, problems);

  return (
    <Screen footer={party ? <Button title="Salvar" loading={busy} onPress={() => save(false)} /> : (
      <View style={styles.inline}>
        <Button kind="secondary" title="Salvar rascunho" disabled={busy} style={styles.flex} onPress={() => save(false)} />
        <Button title="Publicar" loading={busy} style={styles.flex} onPress={() => save(true)} />
      </View>
    )}>
      <Stack.Screen options={{ title: party ? 'Editar festa' : 'Nova festa' }} />
      {Object.keys(errors).length > 0 && <Notice kind="bad">Confira os campos destacados.</Notice>}
      <Field label="Nome da festa" value={title} onChangeText={setTitle} maxLength={150} error={errors.title} />
      {dateLocked ? (
        <Notice>A festa está adiada. Para escolher a nova data, volte e use Remarcar.</Notice>
      ) : (
        <>
          <DateField label="Começa" value={startsWall} onChange={moveStart} error={errors.startsAt} />
          <DateField label="Termina" value={endsWall} onChange={setEndsWall} error={errors.endsAt} />
          {timezone !== deviceTimeZone() && <Txt v="small" color="muted">No horário do lugar da festa ({timezone.split('/').pop()!.replace(/_/g, ' ')}).</Txt>}
          {party?.status === 'PUBLICADA' && datesChanged && <Notice>Quem marcou &quot;Vou&quot; ou favoritou recebe um aviso da nova data.</Notice>}
        </>
      )}

      <Txt v="heading">Onde</Txt>
      {venue ? (
        <Row icon="business-outline" title={venue.name} subtitle="Local cadastrado" right={<Button small kind="secondary" title="Trocar" onPress={() => setVenue(null)} />} />
      ) : (
        <>
          <VenuePicker onPick={(v) => setVenue({ id: v.id, name: v.name, point: v })} />
          <PlaceFields place={place} onChange={setPlace} errors={errors} />
        </>
      )}

      <Choice label="Preço" value={pricing} onChange={setPricing} error={errors.pricing} options={[{ key: 'FREE', label: 'Gratuita' }, { key: 'PAID', label: 'Paga' }, { key: 'UNKNOWN', label: 'Ainda não sei' }]} />
      {pricing === 'PAID' && (
        <View style={[styles.inline, { alignItems: 'flex-start' }]}>
          <View style={styles.flex}><Field label="Menor preço (R$)" value={priceMin} onChangeText={setPriceMin} keyboardType="decimal-pad" error={errors.priceMin} /></View>
          <View style={styles.flex}><Field label="Maior preço (R$)" value={priceMax} onChangeText={setPriceMax} keyboardType="decimal-pad" error={errors.priceMax} /></View>
        </View>
      )}
      <Choice label="Classificação" value={age} onChange={setAge} error={errors.ageRating} options={(['LIVRE', 'CATORZE', 'DEZESSEIS', 'DEZOITO'] as const).map((key) => ({ key, label: AGE_LABEL[key] }))} />
      <View style={styles.field}>
        <Txt v="label">Estilos (até 5)</Txt>
        <View style={styles.wrap}>
          {genreList.data?.map((g) => <Chip key={g.slug} title={g.name} selected={genres.includes(g.slug)} onPress={() => toggleGenre(g.slug)} />)}
        </View>
        {errors.genres && <Txt v="small" color="bad">{errors.genres}</Txt>}
      </View>
      <Field label="Line-up (um nome por linha)" value={lineup} onChangeText={setLineup} multiline error={errors.lineup} />
      <Field label="Descrição" value={description} onChangeText={setDescription} multiline maxLength={5000} error={errors.description} />
      <Field label="Link dos ingressos" value={ticketUrl} onChangeText={setTicketUrl} keyboardType="url" autoCapitalize="none" autoCorrect={false} placeholder="https://" maxLength={500} error={errors.ticketUrl} />
      <ImageField
        label="Imagens" images={images} max={10} onChange={setImages}
        hint={hasExternal ? 'As imagens atuais vieram da importação. Se você adicionar ou remover alguma, elas saem da festa.' : 'A primeira é a capa.'}
      />
    </Screen>
  );
}
