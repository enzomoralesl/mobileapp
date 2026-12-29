import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { api } from '@/api';
import type { Venue } from '@/api/types';
import { ImageField } from '@/components/image-picker';
import { EMPTY_PLACE, PlaceFields, placeErrors, placePoint } from '@/components/place-fields';
import { Button, ErrorView, Field, Loading, Screen } from '@/components/ui';
import { useSubmit } from '@/lib/form';
import { goBack, storageKey } from '@/lib/links';
import { uploadPending, type FormImage } from '@/lib/upload';

export default function VenueFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const venue = useQuery({ queryKey: ['venue', id], queryFn: () => api.venues.get(id!), enabled: !!id });
  if (id && venue.isLoading) return <Loading />;
  if (id && !venue.data) return <Screen><ErrorView error={venue.error} onRetry={venue.refetch} /></Screen>;
  return <VenueForm venue={venue.data} />;
}

function VenueForm({ venue }: { venue?: Venue }) {
  const queryClient = useQueryClient();
  const { busy, errors, submit } = useSubmit();
  const [place, setPlace] = useState(venue ? {
    name: venue.name, address: venue.address ?? '', city: venue.city, latitude: String(venue.latitude), longitude: String(venue.longitude),
  } : EMPTY_PLACE);
  const [description, setDescription] = useState(venue?.description ?? '');
  const [images, setImages] = useState<FormImage[]>(venue?.imageUrl ? [{ uri: venue.imageUrl, key: storageKey(venue.imageUrl) }] : []);

  const save = () => submit(async () => {
    // Sem foto, a chave vazia apaga a anterior; uma foto que já estava lá fica como está.
    const imageKey = images[0]?.key ? undefined : ((await uploadPending(images, 'VENUE_IMAGE'))[0] ?? '');
    const body = {
      name: place.name.trim(), address: place.address.trim(), city: place.city.trim(), ...placePoint(place)!,
      description: description.trim(), imageKey,
    };
    const saved = venue ? await api.venues.update(venue.id, body) : await api.venues.create(body);
    for (const key of ['venue', 'venues', 'parties', 'party']) void queryClient.invalidateQueries({ queryKey: [key] });
    if (venue) goBack();
    else router.replace(`/venue/${saved.id}`);
  }, placeErrors(place, 'name'));

  return (
    <Screen footer={<Button title={venue ? 'Salvar' : 'Cadastrar local'} loading={busy} onPress={save} />}>
      <Stack.Screen options={{ title: venue ? 'Editar local' : 'Novo local' }} />
      <PlaceFields place={place} onChange={setPlace} errors={errors} />
      <Field label="Descrição (opcional)" value={description} onChangeText={setDescription} multiline maxLength={2000} error={errors.description} />
      <ImageField label="Foto (opcional)" images={images} max={1} onChange={setImages} />
    </Screen>
  );
}
