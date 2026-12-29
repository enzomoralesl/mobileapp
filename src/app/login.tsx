import { router } from 'expo-router';
import { useState } from 'react';

import { useSession } from '@/auth/session';
import { Button, Field, Screen, Txt } from '@/components/ui';
import { useSubmit } from '@/lib/form';

export default function LoginScreen() {
  const { signIn } = useSession();
  const { busy, submit } = useSubmit();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  // Ao entrar, a rota deixa de existir para quem tem sessão e o navegador volta sozinho para a tela anterior.
  const enter = () => submit(() => signIn(login.trim(), password));
  return (
    <Screen>
      <Txt v="display" accessibilityRole="header">BORA?</Txt>
      <Field label="E-mail ou usuário" value={login} onChangeText={setLogin} autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username" keyboardType="email-address" />
      <Field label="Senha" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={enter} returnKeyType="go" />
      <Button title="Entrar" loading={busy} disabled={!login.trim() || !password} onPress={enter} />
      <Button title="Esqueci a senha" kind="plain" onPress={() => router.push('/forgot-password')} />
      <Button title="Criar conta" kind="secondary" onPress={() => router.replace('/register')} />
    </Screen>
  );
}
