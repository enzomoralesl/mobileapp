import { api } from '@/api';
import { TokenScreen } from '@/components/token-screen';

export default function ConfirmEmailScreen() {
  return <TokenScreen text="Confirme para passar a usar este endereço na sua conta." action="Confirmar novo e-mail" done="E-mail alterado" run={(token) => api.auth.confirmEmailChange(token)} />;
}
