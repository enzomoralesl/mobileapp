import { router } from 'expo-router';
import { useState } from 'react';

import { api } from '@/api';
import { Button, Field, Notice, Screen, Txt } from '@/components/ui';
import { useSubmit } from '@/lib/form';

export default function ForgotPasswordScreen() {
  const { busy, submit } = useSubmit();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  return (
    <Screen>
      <Txt>Digite o e-mail da sua conta e enviamos um link para criar uma senha nova. O link vale por 1 hora.</Txt>
      <Field label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
      <Button title={sent ? 'Enviar de novo' : 'Enviar link'} kind={sent ? 'secondary' : 'primary'} loading={busy} disabled={!email.trim()} onPress={() => submit(async () => {
        await api.auth.forgotPassword(email.trim());
        setSent(true);
      })} />
      {sent && (
        <Notice kind="good" action={{ title: 'Já tenho o código', onPress: () => router.push('/reset-password') }}>
          Se existir uma conta com esse e-mail, o link chega em alguns minutos.
        </Notice>
      )}
    </Screen>
  );
}
