import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, View } from 'react-native';

import { dateTimeText } from '@/lib/dates';

import { Button, styles, Txt } from './ui';

type Props = { label: string; value: Date; onChange: (date: Date) => void; error?: string };

/** Data e hora: seletor compacto no iOS; no Android, o diálogo da data seguido do diálogo da hora. */
export function DateField({ label, value, onChange, error }: Props) {
  const openAndroid = () =>
    DateTimePickerAndroid.open({
      value, mode: 'date',
      onValueChange: (_, day) =>
        DateTimePickerAndroid.open({ value: day, mode: 'time', is24Hour: true, onValueChange: (_e, full) => onChange(full) }),
    });
  return (
    <View style={styles.field}>
      <Txt v="label">{label}</Txt>
      {Platform.OS === 'ios' ? (
        <DateTimePicker
          value={value} mode="datetime" display="compact" locale="pt-BR" style={styles.start}
          onValueChange={(_, date) => onChange(date)}
        />
      ) : (
        <Button kind="secondary" icon="calendar-outline" title={dateTimeText(value.toISOString())} onPress={openAndroid} />
      )}
      {error && <Txt v="small" color="bad">{error}</Txt>}
    </View>
  );
}
