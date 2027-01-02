import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View } from 'react-native';

import { api } from '@/api';
import { useSession } from '@/auth/session';
import { useOverlay } from '@/components/overlay';
import { space } from '@/components/theme';
import { Avatar, Button, Card, ErrorView, Loading, Notice, Row, Screen, styles, Txt } from '@/components/ui';
import { useAction } from '@/lib/queries';
import { ROLE_LABEL } from '@/lib/text';

export default function ProfileScreen() {
  const { signedIn, me, signOut } = useSession();
  const overlay = useOverlay();
  const meQuery = useQuery({ queryKey: ['me'], queryFn: api.me.get, enabled: signedIn });
  const resend = useAction(api.auth.resendVerification, { done: 'Enviamos um novo link para o seu e-mail' });

  if (!signedIn) {
    return (
      <Screen top>
        <Txt v="display" accessibilityRole="header">SUA PRÓXIMA FESTA COMEÇA AQUI</Txt>
        <Txt color="muted">Com uma conta você marca presença, guarda favoritas, avalia, comenta e recebe avisos quando algo muda.</Txt>
        <Button title="Criar conta" onPress={() => router.push('/register')} />
        <Button title="Já tenho conta" kind="secondary" onPress={() => router.push('/login')} />
      </Screen>
    );
  }
  if (!me) {
    return <Screen top>{meQuery.isError ? <ErrorView error={meQuery.error} onRetry={meQuery.refetch} /> : <Loading />}</Screen>;
  }
  const leave = async () => {
    const ok = await overlay.confirm({ title: 'Sair da conta?', action: 'Sair' });
    if (ok !== null) await signOut();
  };
  const organizer = me.role !== 'USER';
  return (
    <Screen top padded={false} onRefresh={meQuery.refetch} refreshing={meQuery.isRefetching}>
      <View style={{ padding: space.lg, gap: space.lg }}>
        <View style={[styles.inline, { gap: space.lg }]}>
          <Avatar user={me} size={72} />
          <View style={styles.flex}>
            <Txt v="title" numberOfLines={2}>{me.name}</Txt>
            <Txt color="muted">@{me.username}</Txt>
            {organizer && <Txt v="label">{ROLE_LABEL[me.role]}</Txt>}
          </View>
        </View>
        <View style={styles.wrap}>
          <Button small kind="secondary" title="Ver meu perfil" onPress={() => router.push(`/user/${me.username}`)} />
          <Button small kind="secondary" title="Editar perfil" onPress={() => router.push('/settings/profile')} />
        </View>
        {!me.emailVerified && (
          <Notice action={{ title: 'Reenviar link', onPress: () => resend.mutate() }}>
            Confirme seu e-mail pelo link que enviamos para {me.email}. Sem isso, talvez você não consiga comentar, postar e avaliar.
          </Notice>
        )}
        {!me.emailVerified && <Button small kind="plain" title="Já tenho o código" style={styles.start} onPress={() => router.push('/verify-email')} />}
      </View>
      <Group title="Festas">
        <Row icon="calendar-outline" title="Minha agenda" subtitle='Festas em que marquei "Vou" e "Fui"' onPress={() => router.push('/me/attendances')} />
        <Row icon="bookmark-outline" title="Favoritas" onPress={() => router.push('/me/favorites')} />
        <Row icon="business-outline" title="Locais que sigo" onPress={() => router.push('/me/venues')} />
      </Group>
      <Group title="Organizar">
        {organizer ? (
          <>
            <Row icon="add-circle-outline" title="Criar festa" onPress={() => router.push('/party/form')} />
            <Row icon="ticket-outline" title="Festas que organizo" onPress={() => router.push('/me/parties')} />
            <Row icon="business-outline" title="Cadastrar local" onPress={() => router.push('/venue/form')} />
          </>
        ) : (
          <Row icon="megaphone-outline" title="Quero organizar festas" subtitle="Peça para publicar festas no FindParty" onPress={() => router.push('/settings/organizer')} />
        )}
        {me.role === 'ADMIN' && <Row icon="shield-checkmark-outline" title="Administração" subtitle="Pedidos, denúncias e contas" onPress={() => router.push('/admin')} />}
      </Group>
      <Group title="Conta">
        <Row icon="person-add-outline" title="Pedidos para seguir" onPress={() => router.push('/me/follow-requests')} />
        {!organizer && <Row icon="ban-outline" title="Bloqueados" onPress={() => router.push('/me/blocks')} />}
        <Row icon="lock-closed-outline" title="Conta e segurança" subtitle="Senha, e-mail, seus dados e exclusão" onPress={() => router.push('/settings/account')} />
        <Row icon="log-out-outline" title="Sair" onPress={leave} />
      </Group>
    </Screen>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: space.lg }}>
      <Txt v="heading" style={{ paddingHorizontal: space.lg, paddingBottom: space.xs }}>{title}</Txt>
      <Card style={{ padding: 0, gap: 0, borderRadius: 0 }}>{children}</Card>
    </View>
  );
}
