import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api';
import { reachableUrl } from '@/api/config';
import type { When } from '@/api/types';
import { useSession } from '@/auth/session';
import { PagedList } from '@/components/list';
import { PartyCard } from '@/components/party-card';
import { space } from '@/components/theme';
import { Button, Chip, ErrorView, Loading, Screen, styles, Txt } from '@/components/ui';
import { useAction, usePages } from '@/lib/queries';
import { plural } from '@/lib/text';

export default function VenueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me, requireLogin } = useSession();
  const [when, setWhen] = useState<When>('upcoming');
  const venue = useQuery({ queryKey: ['venue', id], queryFn: () => api.venues.get(id) });
  const parties = usePages(['parties', 'venue', id, when], (p) => api.venues.parties(id, when, p));
  const follow = useAction((on: boolean) => api.venues.follow(id, on), { invalidate: [['venue', id], ['me-list', 'venues']] });

  if (venue.isLoading) return <Loading />;
  if (!venue.data) return <Screen><ErrorView error={venue.error} onRetry={venue.refetch} /></Screen>;
  const v = venue.data;
  const following = v.followedByMe === true;
  const header = (
    <View style={{ gap: space.md }}>
      {v.imageUrl && <Image source={reachableUrl(v.imageUrl)} style={{ height: 200, borderRadius: 10 }} contentFit="cover" accessibilityLabel={`Foto de ${v.name}`} />}
      <Txt v="display" accessibilityRole="header">{v.name}</Txt>
      <Txt color="muted">{[v.address, v.city].filter(Boolean).join(', ')}</Txt>
      {v.description && <Txt>{v.description}</Txt>}
      <View style={styles.inline}>
        <Button title={following ? 'Seguindo' : 'Seguir'} kind={following ? 'secondary' : 'primary'} loading={follow.isPending} onPress={() => requireLogin(() => follow.mutate(!following))} />
        <Txt v="small" color="muted" style={styles.flex}>{plural(v.followerCount, 'seguidor', 'seguidores')}. Quem segue recebe aviso de festa nova aqui.</Txt>
      </View>
      {/* A API não diz quem cadastrou o local; se não for a pessoa, ela recusa a edição com a explicação. */}
      {me && me.role !== 'USER' && <Button small kind="plain" title="Editar local" icon="create-outline" style={styles.start} onPress={() => router.push(`/venue/form?id=${id}`)} />}
      <View style={styles.wrap}>
        <Chip title="Próximas festas" selected={when === 'upcoming'} onPress={() => setWhen('upcoming')} />
        <Chip title="Festas passadas" selected={when === 'past'} onPress={() => setWhen('past')} />
      </View>
    </View>
  );
  return (
    <>
      <Stack.Screen options={{ title: '' }} />
      <PagedList query={parties} header={header} padded gap={space.md} render={(p) => <PartyCard party={p} />} empty={{ title: when === 'past' ? 'Nenhuma festa passada' : 'Nenhuma festa marcada aqui', icon: 'ticket-outline' }} />
    </>
  );
}
