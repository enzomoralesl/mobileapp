import { api } from '@/api';
import { TokenScreen } from '@/components/token-screen';

export default function VerifyEmailScreen() {
  return <TokenScreen text="Confirme que este e-mail é seu para comentar, postar e avaliar." action="Confirmar e-mail" done="E-mail confirmado" run={(token) => api.auth.verifyEmail(token)} />;
}
