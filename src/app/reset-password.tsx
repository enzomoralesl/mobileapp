import { api, client } from '@/api';
import { TokenScreen } from '@/components/token-screen';

export default function ResetPasswordScreen() {
  return (
    <TokenScreen
      newPassword text="Escolha a senha nova. Por segurança, você precisa entrar de novo em todos os aparelhos." action="Salvar senha" done="Senha alterada. Entre com a nova."
      run={async (token, password) => {
        await api.auth.resetPassword(token, password);
        await client.dropSession(); // o servidor já encerrou todas as sessões
      }}
    />
  );
}
