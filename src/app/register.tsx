import { useState } from 'react';
import { Linking } from 'react-native';

import { api } from '@/api';
import { TERMS_URL } from '@/api/config';
import { useSession } from '@/auth/session';
import { useOverlay } from '@/components/overlay';
import { Button, Field, Screen, styles, Toggle, Txt } from '@/components/ui';
import { maskBirthDate, parseBirthDate } from '@/lib/dates';
import { useSubmit } from '@/lib/form';

export default function RegisterScreen() {
  const { signIn } = useSession();
  const overlay = useOverlay();
  const { busy, errors, submit } = useSubmit();
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '', city: '', birth: '' });
  const [acceptTerms, setAcceptTerms] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));
  const birthDate = parseBirthDate(form.birth);

  const create = () => submit(async () => {
    const username = form.username.trim();
    await api.auth.register({
      name: form.name.trim(), username, email: form.email.trim(), password: form.password, city: form.city.trim(),
      birthDate: birthDate!, acceptTerms,
    });
    await signIn(username, form.password);
    overlay.toast('Conta criada. Confirme seu e-mail pelo link que enviamos.');
  }, {
    name: !form.name.trim() && 'Digite seu nome',
    username: !/^[A-Za-z0-9._]{3,30}$/.test(form.username.trim()) && 'De 3 a 30 caracteres: letras, números, ponto ou underline',
    email: !/^\S+@\S+\.\S+$/.test(form.email.trim()) && 'Digite um e-mail válido',
    password: form.password.length < 8 && 'A senha precisa de pelo menos 8 caracteres',
    city: !form.city.trim() && 'Digite sua cidade',
    birthDate: !birthDate && 'Digite a data como DD/MM/AAAA',
    acceptTerms: !acceptTerms && 'É preciso aceitar os termos de uso',
  });

  return (
    <Screen>
      <Field label="Nome" value={form.name} onChangeText={set('name')} error={errors.name} maxLength={100} autoComplete="name" />
      <Field label="Usuário" value={form.username} onChangeText={set('username')} error={errors.username} maxLength={30} autoCapitalize="none" autoCorrect={false} autoComplete="username-new" hint="É como as pessoas mencionam você: @usuario" />
      <Field label="E-mail" value={form.email} onChangeText={set('email')} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
      <Field label="Senha" value={form.password} onChangeText={set('password')} error={errors.password} secureTextEntry maxLength={72} autoComplete="new-password" textContentType="newPassword" hint="Pelo menos 8 caracteres" />
      <Field label="Cidade" value={form.city} onChangeText={set('city')} error={errors.city} maxLength={100} hint="Mostramos as festas dela primeiro" />
      <Field label="Data de nascimento" value={form.birth} onChangeText={(v) => set('birth')(maskBirthDate(v))} error={errors.birthDate} placeholder="DD/MM/AAAA" keyboardType="number-pad" maxLength={10} hint="Só você vê" />
      {TERMS_URL && <Button small kind="plain" title="Ler os termos de uso" icon="open-outline" style={styles.start} onPress={() => void Linking.openURL(TERMS_URL!)} />}
      <Toggle label="Li e aceito os termos de uso" value={acceptTerms} onChange={setAcceptTerms} />
      {errors.acceptTerms && <Txt v="small" color="bad">{errors.acceptTerms}</Txt>}
      <Button title="Criar conta" loading={busy} onPress={create} />
    </Screen>
  );
}
