import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api';
import { useSession } from '@/auth/session';
import { PagedList } from '@/components/list';
import { PersonRow } from '@/components/people';
import { space } from '@/components/theme';
import { Field } from '@/components/ui';
import { usePages } from '@/lib/queries';

/** Seguidores ou seguindo de alguém; sem `username`, a busca de pessoas. */
export default function PeopleScreen() {
  const { username, list } = useLocalSearchParams<{ username?: string; list?: 'followers' | 'following' }>();
  return username ? <Follows username={username} list={list ?? 'followers'} /> : <PeopleSearch />;
}

function Follows({ username, list }: { username: string; list: 'followers' | 'following' }) {
  const people = usePages(['people', list, username], (p) => api.users[list](username, p));
  return (
    <>
      <Stack.Screen options={{ title: list === 'followers' ? 'Seguidores' : 'Seguindo' }} />
      <PagedList query={people} render={(u) => <PersonRow user={u} />} empty={{ title: 'Ninguém por aqui ainda', icon: 'people-outline' }} />
    </>
  );
}

function PeopleSearch() {
  const { signedIn } = useSession();
  const [typed, setTyped] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setQ(typed.trim().replace(/^@/, '')), 350);
    return () => clearTimeout(timer);
  }, [typed]);
  const longEnough = q.length >= 2;
  const people = usePages(['people', 'search', q], (p) => api.users.search(q, p), signedIn && longEnough);
  return (
    <>
      <Stack.Screen options={{ title: 'Achar pessoas' }} />
      <PagedList
        query={people} render={(u) => <PersonRow user={u} />}
        header={<View style={{ padding: space.lg }}><Field label="Nome ou usuário" value={typed} onChangeText={setTyped} autoCapitalize="none" autoCorrect={false} autoFocus /></View>}
        empty={longEnough ? { title: 'Ninguém encontrado', icon: 'search' } : { title: 'Digite pelo menos 2 letras', icon: 'search' }}
      />
    </>
  );
}
