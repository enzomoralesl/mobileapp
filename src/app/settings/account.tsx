import { useQueryClient } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Share } from 'react-native';

import { api, client } from '@/api';
import type { Me } from '@/api/types';
import { useSession } from '@/auth/session';
import { useOverlay } from '@/components/overlay';
import { Button, Card, Field, Loading, Notice, Screen, Txt } from '@/components/ui';
import { useSubmit } from '@/lib/form';

export default function AccountScreen() {
  const { me } = useSession();
  if (!me) return <Loading />;
  return (
    <Screen>
      <Username me={me} />
      <Email me={me} />
      <Password me={me} />
      <DataAndSessions />
    </Screen>
  );
}

function Username({ me }: { me: Me }) {
  const overlay = useOverlay();
  const queryClient = useQueryClient();
  const { busy, errors, submit } = useSubmit();
  const [username, setUsername] = useState(me.username);
  const changed = username.trim().toLowerCase() !== me.username;
  return (
    <Card>
      <Txt v="heading">Usuário</Txt>
      <Field label="Usuário" value={username} onChangeText={setUsername} maxLength={30} autoCapitalize="none" autoCorrect={false} error={errors.username} hint="Dá para trocar uma vez a cada 30 dias" />
      <Button small title="Trocar usuário" disabled={!changed} loading={busy} onPress={() => submit(async () => {
        queryClient.setQueryData(['me'], await api.me.changeUsername(username.trim()));
        overlay.toast('Usuário alterado');
      })} />
    </Card>
  );
}

function Email({ me }: { me: Me }) {
  const { busy, errors, submit } = useSubmit();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  return (
    <Card>
      <Txt v="heading">E-mail</Txt>
      <Txt color="muted">{me.email}{me.emailVerified ? '' : ' (ainda não confirmado)'}</Txt>
      {!me.emailVerified && <Button small kind="secondary" title="Tenho o código de confirmação" onPress={() => router.push('/verify-email')} />}
      <Field label="Novo e-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} error={errors.newEmail} />
      <Field label="Sua senha" value={password} onChangeText={setPassword} secureTextEntry error={errors.password} />
      <Button small title="Trocar e-mail" disabled={!email.trim() || !password} loading={busy} onPress={() => submit(async () => {
        await api.me.changeEmail(email.trim(), password);
        setSentTo(email.trim());
        setEmail('');
        setPassword('');
      })} />
      {sentTo && <Notice kind="good" action={{ title: 'Já tenho o código', onPress: () => router.push('/confirm-email') }}>Enviamos um link para {sentTo}. O e-mail só muda quando você confirmar.</Notice>}
    </Card>
  );
}

function Password({ me }: { me: Me }) {
  const overlay = useOverlay();
  const { signIn } = useSession();
  const { busy, errors, submit } = useSubmit();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  return (
    <Card>
      <Txt v="heading">Senha</Txt>
      <Field label="Senha atual" value={current} onChangeText={setCurrent} secureTextEntry error={errors.currentPassword} />
      <Field label="Nova senha" value={next} onChangeText={setNext} secureTextEntry maxLength={72} error={errors.newPassword} hint="Pelo menos 8 caracteres. Os outros aparelhos saem da conta." />
      <Button small title="Trocar senha" disabled={!current || next.length < 8} loading={busy} onPress={() => submit(async () => {
        await api.me.changePassword(current, next);
        await signIn(me.username, next); // a troca encerra todas as sessões, inclusive esta
        overlay.toast('Senha alterada');
      })} />
    </Card>
  );
}

function DataAndSessions() {
  const overlay = useOverlay();
  const { busy, submit } = useSubmit();
  const exportData = () => submit(async () => {
    const json = JSON.stringify(await api.me.exportData(), null, 2);
    if (Platform.OS !== 'ios') {
      await Share.share({ title: 'Meus dados do FindParty', message: json });
      return;
    }
    const file = new File(Paths.cache, 'findparty-meus-dados.json');
    file.create({ overwrite: true });
    file.write(json);
    await Share.share({ url: file.uri });
  });
  const leaveAll = async () => {
    const ok = await overlay.confirm({ title: 'Sair de todos os aparelhos?', message: 'Você precisa entrar de novo em cada um, inclusive neste.', action: 'Sair de todos' });
    if (ok === null) return;
    await submit(async () => {
      await api.auth.logoutAll();
      await client.dropSession();
    });
  };
  const remove = async () => {
    const password = await overlay.confirm({
      title: 'Excluir sua conta?', danger: true, action: 'Excluir para sempre',
      message: 'Não dá para desfazer. Suas festas futuras são canceladas, suas avaliações são apagadas e seus comentários e posts ficam sem o seu nome.',
      input: { label: 'Digite sua senha', secure: true, required: true },
    });
    if (!password) return;
    await submit(async () => {
      await api.me.remove(password);
      await client.dropSession();
      overlay.toast('Conta excluída');
    });
  };
  return (
    <Card>
      <Txt v="heading">Seus dados e sessões</Txt>
      <Button small kind="secondary" title="Exportar meus dados" disabled={busy} onPress={exportData} />
      <Button small kind="secondary" title="Sair de todos os aparelhos" disabled={busy} onPress={leaveAll} />
      <Button small kind="danger" title="Excluir conta" disabled={busy} onPress={remove} />
    </Card>
  );
}
