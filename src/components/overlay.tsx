import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/api';

import { radius, space, useTheme } from './theme';
import { Button, Field, Row, Txt, type IconName } from './ui';

type Confirm = {
  title: string;
  message?: string;
  action: string;
  danger?: boolean;
  /** Pede um texto junto com a confirmação (motivo, senha, resposta). */
  input?: { label: string; required?: boolean; min?: number; max?: number; secure?: boolean; initial?: string; multiline?: boolean };
};
export type MenuItem = { title: string; icon: IconName; onPress: () => void; danger?: boolean };
type Overlay = {
  /** Texto digitado (vazio quando não há campo) ou null se a pessoa desistiu. */
  confirm: (options: Confirm) => Promise<string | null>;
  menu: (items: MenuItem[]) => void;
  toast: (message: string) => void;
  /** Mostra a mensagem que a API devolveu. */
  fail: (error: unknown) => void;
};

const OverlayContext = createContext<Overlay | null>(null);

export function useOverlay(): Overlay {
  const value = use(OverlayContext);
  if (!value) throw new Error('useOverlay fora do OverlayProvider');
  return value;
}

export function errorText(error: unknown): string {
  if (error instanceof ApiError && error.status === 429) {
    return error.retryAfter
      ? `Muitas tentativas seguidas. Espere ${Math.ceil(error.retryAfter / 60)} min e tente de novo.`
      : 'Muitas tentativas seguidas. Espere um pouco e tente de novo.';
  }
  if (error instanceof ApiError && error.fields.length) {
    return error.fields.map((f) => f.message).join('. ');
  }
  return error instanceof Error ? error.message : 'Algo deu errado. Tente de novo.';
}

type Asking = Confirm & { resolve: (value: string | null) => void };

export function OverlayProvider({ children }: { children: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [asking, setAsking] = useState<Asking | null>(null);
  const [items, setItems] = useState<MenuItem[] | null>(null);
  const [message, setMessage] = useState<{ text: string } | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), Math.max(3000, message.text.length * 60));
    return () => clearTimeout(timer);
  }, [message]);

  const toast = (text: string) => setMessage({ text });
  const value: Overlay = {
    confirm: (options) => new Promise((resolve) => setAsking({ ...options, resolve })),
    menu: setItems,
    toast,
    fail: (error) => toast(errorText(error)),
  };
  const answer = (result: string | null) => {
    asking?.resolve(result);
    setAsking(null);
  };

  return (
    <OverlayContext value={value}>
      {children}
      <Modal visible={asking !== null} transparent animationType="fade" onRequestClose={() => answer(null)}>
        {asking && <Dialog asking={asking} onAnswer={answer} />}
      </Modal>
      <Modal visible={items !== null} transparent animationType="slide" onRequestClose={() => setItems(null)}>
        <Pressable accessibilityLabel="Fechar menu" style={local.backdropEnd} onPress={() => setItems(null)}>
          <View style={[local.sheet, { backgroundColor: t.surface, paddingBottom: insets.bottom + space.sm }]}>
            {items?.map((item) => (
              <Row
                key={item.title} title={item.title} icon={item.icon} danger={item.danger} right={<View />}
                onPress={() => {
                  setItems(null);
                  // No iOS um modal não abre enquanto o anterior ainda está fechando.
                  setTimeout(item.onPress, 350);
                }}
              />
            ))}
          </View>
        </Pressable>
      </Modal>
      {message && (
        <View pointerEvents="none" accessibilityLiveRegion="polite" role="alert"
          style={[local.toast, { backgroundColor: t.ink, bottom: insets.bottom + 76 }]}>
          <Txt v="small" color="bg">{message.text}</Txt>
        </View>
      )}
    </OverlayContext>
  );
}

function Dialog({ asking, onAnswer }: { asking: Asking; onAnswer: (value: string | null) => void }) {
  const t = useTheme();
  const { input } = asking;
  const [text, setText] = useState(input?.initial ?? '');
  const size = text.trim().length;
  const invalid = !!input && ((input.required && size === 0) || (size > 0 && size < (input.min ?? 0)));
  return (
    <KeyboardAvoidingView behavior="padding" style={local.backdropCenter}>
      <View accessibilityViewIsModal style={[local.dialog, { backgroundColor: t.surface }]}>
        <Txt v="heading">{asking.title}</Txt>
        {asking.message && <Txt color="muted">{asking.message}</Txt>}
        {input && (
          <Field
            label={input.label} value={text} onChangeText={setText} maxLength={input.max} secureTextEntry={input.secure}
            multiline={input.multiline} autoFocus autoCapitalize={input.secure ? 'none' : 'sentences'}
            hint={input.min ? `Pelo menos ${input.min} caracteres` : undefined}
          />
        )}
        <Button title={asking.action} kind={asking.danger ? 'danger' : 'primary'} disabled={invalid}
          onPress={() => onAnswer(input?.secure ? text : text.trim())} />
        <Button title="Voltar" kind="plain" onPress={() => onAnswer(null)} />
      </View>
    </KeyboardAvoidingView>
  );
}

const local = StyleSheet.create({
  backdropEnd: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0008' },
  backdropCenter: { flex: 1, justifyContent: 'center', padding: space.xl, backgroundColor: '#0008' },
  sheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingTop: space.sm, width: '100%', maxWidth: 640, alignSelf: 'center' },
  dialog: { borderRadius: 16, padding: space.xl, gap: space.md, width: '100%', maxWidth: 440, alignSelf: 'center' },
  toast: {
    position: 'absolute', left: space.lg, right: space.lg, maxWidth: 560, marginHorizontal: 'auto', borderRadius: radius.md,
    paddingHorizontal: space.lg, paddingVertical: space.md,
  },
});
