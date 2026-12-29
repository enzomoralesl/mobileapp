import { View } from 'react-native';

import { useTheme } from './theme';
import { styles, Txt } from './ui';

type Props = { label: string; value: Date; onChange: (date: Date) => void; error?: string };

/** O seletor nativo não existe no navegador; aqui vale o campo de data e hora do próprio navegador. */
export function DateField({ label, value, onChange, error }: Props) {
  const t = useTheme();
  const local = new Date(value.getTime() - value.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  return (
    <View style={styles.field}>
      <Txt v="label">{label}</Txt>
      <input
        type="datetime-local" aria-label={label} value={local}
        onChange={(e) => e.target.value && onChange(new Date(e.target.value))}
        style={{ minHeight: 48, borderRadius: 10, border: `1px solid ${t.line}`, padding: '0 14px', fontSize: 16, background: t.surface, color: t.ink }}
      />
      {error && <Txt v="small" color="bad">{error}</Txt>}
    </View>
  );
}
