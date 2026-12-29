import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api';
import type { AttendanceVisibility, Me } from '@/api/types';
import { useSession } from '@/auth/session';
import { useOverlay } from '@/components/overlay';
import { space } from '@/components/theme';
import { Avatar, Button, Choice, Field, Loading, Screen, styles, Toggle } from '@/components/ui';
import { useSubmit } from '@/lib/form';
import { VISIBILITY_LABEL } from '@/lib/text';
import { pickImages, uploadImage } from '@/lib/upload';
import { goBack } from '@/lib/links';

export default function EditProfileScreen() {
  const { me } = useSession();
  return me ? <ProfileForm me={me} /> : <Loading />;
}

function ProfileForm({ me }: { me: Me }) {
  const overlay = useOverlay();
  const queryClient = useQueryClient();
  const { busy, errors, submit } = useSubmit();
  const [name, setName] = useState(me.name);
  const [city, setCity] = useState(me.city);
  const [bio, setBio] = useState(me.bio ?? '');
  // undefined = sem mudança; null = remover a foto
  const [photo, setPhoto] = useState<string | null | undefined>(undefined);
  const [visibility, setVisibility] = useState<AttendanceVisibility>(me.attendanceVisibility);
  const [privateAccount, setPrivate] = useState(me.privateAccount);

  const choosePhoto = async () => {
    try {
      const [uri] = await pickImages(1, true);
      if (uri) setPhoto(uri);
    } catch {
      overlay.toast('Não foi possível abrir essa imagem. Tente outra.');
    }
  };
  const save = () => submit(async () => {
    const photoKey = photo === undefined ? undefined : photo === null ? '' : await uploadImage(photo, 'AVATAR');
    const updated = await api.me.update({ name: name.trim(), city: city.trim(), bio: bio.trim(), photoKey, attendanceVisibility: visibility, privateAccount });
    queryClient.setQueryData(['me'], updated);
    for (const key of ['user', 'people', 'me-list']) void queryClient.invalidateQueries({ queryKey: [key] });
    overlay.toast('Perfil atualizado');
    goBack();
  }, { name: !name.trim() && 'Digite seu nome', city: !city.trim() && 'Digite sua cidade' });

  const photoUrl = photo === undefined ? me.photoUrl : photo;
  return (
    <Screen footer={<Button title="Salvar" loading={busy} onPress={save} />}>
      <View style={[styles.inline, { gap: space.lg }]}>
        <Avatar user={{ name: me.name, photoUrl }} size={80} />
        <View style={{ gap: space.sm }}>
          <Button small kind="secondary" title="Trocar foto" onPress={choosePhoto} />
          {photoUrl && <Button small kind="plain" title="Remover foto" onPress={() => setPhoto(null)} />}
        </View>
      </View>
      <Field label="Nome" value={name} onChangeText={setName} maxLength={100} error={errors.name} />
      <Field label="Cidade" value={city} onChangeText={setCity} maxLength={100} error={errors.city} />
      <Field label="Sobre você" value={bio} onChangeText={setBio} multiline maxLength={500} error={errors.bio} />
      <Toggle
        label="Conta privada" value={privateAccount} onChange={setPrivate}
        hint={me.privateAccount && !privateAccount ? 'Ao abrir a conta, todos os pedidos pendentes são aceitos.' : 'Só quem você aprovar vê seus posts, seguidores e avaliações no perfil.'}
      />
      <Choice
        label="Quem pode ver a que festas eu vou" value={visibility} onChange={setVisibility}
        options={(Object.keys(VISIBILITY_LABEL) as AttendanceVisibility[]).map((key) => ({ key, label: VISIBILITY_LABEL[key] }))}
      />
    </Screen>
  );
}
