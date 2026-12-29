import { useState } from 'react';

import { ApiError } from '@/api';
import { errorText, useOverlay } from '@/components/overlay';

/**
 * Envio de formulário: erros de validação da API vão para o campo certo (`errors[].field`); os demais viram um aviso.
 */
export function useSubmit() {
  const overlay = useOverlay();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = async (run: () => Promise<void>, local: Record<string, string | false | undefined> = {}) => {
    const problems = Object.entries(local).filter((e): e is [string, string] => Boolean(e[1]));
    setErrors(Object.fromEntries(problems));
    if (problems.length > 0) return;
    setBusy(true);
    try {
      await run();
    } catch (error) {
      if (error instanceof ApiError && error.fields.length > 0) {
        setErrors(Object.fromEntries(error.fields.map((f) => [f.field, sentence(f.message)])));
        overlay.toast('Confira os campos destacados.');
      } else {
        overlay.toast(errorText(error));
      }
    }
    setBusy(false);
  };
  return { busy, errors, submit };
}

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
