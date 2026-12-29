import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { api } from '@/api';
import type { Post } from '@/api/types';
import { ImageField } from '@/components/image-picker';
import { Button, ErrorView, Field, Loading, Screen } from '@/components/ui';
import { useSubmit } from '@/lib/form';
import { goBack, storageKey } from '@/lib/links';
import { uploadPending, type FormImage } from '@/lib/upload';

export default function PostFormScreen() {
  const { id, party } = useLocalSearchParams<{ id?: string; party?: string }>();
  const post = useQuery({ queryKey: ['post', id], queryFn: () => api.posts.get(id!), enabled: !!id });
  if (id && post.isLoading) return <Loading />;
  if (id && !post.data) return <Screen><ErrorView error={post.error} onRetry={post.refetch} /></Screen>;
  return <PostForm post={post.data} partyId={party} />;
}

function PostForm({ post, partyId }: { post?: Post; partyId?: string }) {
  const queryClient = useQueryClient();
  const { busy, errors, submit } = useSubmit();
  const [text, setText] = useState(post?.text ?? '');
  const [images, setImages] = useState<FormImage[]>(post?.imageUrls.map((uri) => ({ uri, key: storageKey(uri) })) ?? []);
  const save = () => submit(async () => {
    const keys = await uploadPending(images, 'POST_IMAGE');
    await (post ? api.posts.update(post.id, text.trim(), keys) : api.parties.createPost(partyId!, text.trim(), keys));
    for (const key of ['posts', 'post']) void queryClient.invalidateQueries({ queryKey: [key] });
    goBack();
  });
  return (
    <Screen footer={<Button title={post ? 'Salvar' : 'Publicar'} disabled={!text.trim()} loading={busy} onPress={save} />}>
      <Stack.Screen options={{ title: post ? 'Editar post' : 'Novo post' }} />
      <Field label="O que você quer contar?" value={text} onChangeText={setText} multiline maxLength={2000} error={errors.text} hint="Use @ para mencionar alguém" />
      <ImageField label="Fotos" images={images} max={4} onChange={setImages} />
    </Screen>
  );
}
