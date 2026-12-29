import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput,
  View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { reachableUrl } from '@/api/config';
import type { UserSummary } from '@/api/types';

import { DISPLAY_FONT, radius, space, useTheme, type Theme } from './theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

type Variant = 'display' | 'title' | 'heading' | 'body' | 'strong' | 'small' | 'label';

const TEXT: Record<Variant, TextStyle> = {
  display: { fontFamily: DISPLAY_FONT, fontSize: 32, lineHeight: 42 },
  title: { fontFamily: DISPLAY_FONT, fontSize: 21, lineHeight: 29 },
  heading: { fontSize: 17, lineHeight: 23, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 23 },
  strong: { fontSize: 16, lineHeight: 23, fontWeight: '600' },
  small: { fontSize: 14, lineHeight: 19 },
  label: { fontSize: 14, lineHeight: 19, fontWeight: '600' },
};

export function Txt({ v = 'body', color = 'ink', style, ...props }: TextProps & { v?: Variant; color?: keyof Theme }) {
  const t = useTheme();
  return <Text {...props} style={[TEXT[v], { color: t[color] }, style]} />;
}

export function Icon({ name, size = 22, color = 'ink' }: { name: IconName; size?: number; color?: keyof Theme }) {
  const t = useTheme();
  return <Ionicons name={name} size={size} color={t[color]} />;
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger' | 'plain';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ title, onPress, kind = 'primary', icon, loading, disabled, small, style }: ButtonProps) {
  const t = useTheme();
  const look = {
    primary: { bg: t.brand, fg: 'onBrand' },
    secondary: { bg: t.sunken, fg: 'ink' },
    danger: { bg: t.badBg, fg: 'bad' },
    plain: { bg: 'transparent', fg: 'link' },
  }[kind] as { bg: string; fg: keyof Theme };
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      accessibilityLabel={title}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button, small && styles.buttonSmall, { backgroundColor: look.bg, opacity: off ? 0.5 : pressed ? 0.75 : 1 },
        style,
      ]}>
      {loading ? <ActivityIndicator size="small" color={t[look.fg]} /> : icon && <Icon name={icon} size={18} color={look.fg} />}
      <Txt v={small ? 'label' : 'strong'} color={look.fg} numberOfLines={1}>{title}</Txt>
    </Pressable>
  );
}

export function IconButton({ name, label, onPress, color, size }: {
  name: IconName; label: string; onPress: () => void; color?: keyof Theme; size?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.6 }]}>
      <Icon name={name} color={color} size={size} />
    </Pressable>
  );
}

export function Chip({ title, selected, onPress, icon }: {
  title: string; selected?: boolean; onPress?: () => void; icon?: IconName;
}) {
  const t = useTheme();
  const fg = selected ? 'bg' : 'ink';
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ selected: !!selected }} accessibilityLabel={title}
      disabled={!onPress} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: selected ? t.ink : t.surface, borderColor: selected ? t.ink : t.line, opacity: pressed ? 0.7 : 1 },
      ]}>
      {icon && <Icon name={icon} size={16} color={fg} />}
      <Txt v="label" color={fg}>{title}</Txt>
    </Pressable>
  );
}

/** Abas dentro de uma tela (comentários, posts, avaliações...). */
export function Segments<K extends string>({ options, value, onChange }: {
  options: { key: K; label: string }[]; value: K; onChange: (key: K) => void;
}) {
  const t = useTheme();
  return (
    <View accessibilityRole="tablist" style={[styles.segments, { borderColor: t.line }]}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => onChange(o.key)}
            style={[styles.segment, { borderColor: active ? t.ink : 'transparent' }]}>
            <Txt v="label" color={active ? 'ink' : 'muted'} numberOfLines={1}>{o.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({ label, error, hint, style, ...props }: TextInputProps & {
  label: string; error?: string; hint?: string;
}) {
  const t = useTheme();
  return (
    <View style={styles.field}>
      <Txt v="label">{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={t.muted}
        {...props}
        style={[
          styles.input,
          { backgroundColor: t.surface, borderColor: error ? t.bad : t.line, color: t.ink },
          props.multiline && styles.multiline,
          style,
        ]}
      />
      {error ? <Txt v="small" color="bad">{error}</Txt> : hint ? <Txt v="small" color="muted">{hint}</Txt> : null}
    </View>
  );
}

export function Choice<K extends string>({ label, options, value, onChange, error }: {
  label: string; options: { key: K; label: string }[]; value: K | undefined; onChange: (key: K) => void; error?: string;
}) {
  return (
    <View style={styles.field}>
      <Txt v="label">{label}</Txt>
      <View style={styles.wrap}>
        {options.map((o) => (
          <Chip key={o.key} title={o.label} selected={o.key === value} onPress={() => onChange(o.key)} />
        ))}
      </View>
      {error && <Txt v="small" color="bad">{error}</Txt>}
    </View>
  );
}

export function Toggle({ label, hint, value, onChange }: {
  label: string; hint?: string; value: boolean; onChange: (value: boolean) => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label}
      onPress={() => onChange(!value)} style={styles.toggle}>
      <View style={styles.flex}>
        <Txt v="strong">{label}</Txt>
        {hint && <Txt v="small" color="muted">{hint}</Txt>}
      </View>
      <View style={[styles.track, { backgroundColor: value ? t.good : t.muted, alignItems: value ? 'flex-end' : 'flex-start' }]}>
        <View style={[styles.thumb, { backgroundColor: t.surface }]} />
      </View>
    </Pressable>
  );
}

export function Avatar({ user, size = 40 }: { user: Pick<UserSummary, 'name' | 'photoUrl'> | null; size?: number }) {
  const t = useTheme();
  const box = { width: size, height: size, borderRadius: size / 2, backgroundColor: t.sunken };
  if (user?.photoUrl) return <Image source={reachableUrl(user.photoUrl)} style={box} contentFit="cover" />;
  return (
    <View style={[box, styles.center]}>
      {user ? (
        <Text style={{ color: t.ink, fontWeight: '700', fontSize: size * 0.42 }}>{user.name.charAt(0).toUpperCase()}</Text>
      ) : (
        <Icon name="person" size={size * 0.5} color="muted" />
      )}
    </View>
  );
}

export function Row({ title, subtitle, icon, left, right, onPress, danger }: {
  title: string; subtitle?: string; icon?: IconName; left?: ReactNode; right?: ReactNode; onPress?: () => void; danger?: boolean;
}) {
  const t = useTheme();
  // `right` fica fora da área tocável: um botão dentro de outro some para os leitores de tela.
  return (
    <View style={[styles.row, { borderColor: t.line }]}>
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={onPress && [title, subtitle].filter(Boolean).join(', ')}
        disabled={!onPress} onPress={onPress}
        style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.6 }]}>
        {left ?? (icon && <Icon name={icon} color={danger ? 'bad' : 'ink'} />)}
        <View style={styles.flex}>
          <Txt v="strong" color={danger ? 'bad' : 'ink'} numberOfLines={2}>{title}</Txt>
          {subtitle && <Txt v="small" color="muted" numberOfLines={2}>{subtitle}</Txt>}
        </View>
        {right === undefined && onPress && <Icon name="chevron-forward" size={18} color="muted" />}
      </Pressable>
      {right}
    </View>
  );
}

export function Notice({ kind = 'warn', children, action }: {
  kind?: 'warn' | 'bad' | 'good'; children: ReactNode; action?: { title: string; onPress: () => void };
}) {
  const t = useTheme();
  const bg = { warn: t.warnBg, bad: t.badBg, good: t.goodBg }[kind];
  return (
    <View style={[styles.notice, { backgroundColor: bg }]}>
      <Txt v="small" color={kind}>{children}</Txt>
      {action && <Button small kind="secondary" title={action.title} onPress={action.onPress} style={styles.start} />}
    </View>
  );
}

export function Empty({ title, text, icon = 'sparkles-outline', action }: {
  title: string; text?: string; icon?: IconName; action?: { title: string; onPress: () => void };
}) {
  return (
    <View style={styles.empty}>
      <Icon name={icon} size={36} color="muted" />
      <Txt v="heading" style={styles.centerText}>{title}</Txt>
      {text && <Txt v="small" color="muted" style={styles.centerText}>{text}</Txt>}
      {action && <Button small title={action.title} onPress={action.onPress} />}
    </View>
  );
}

export function ErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <Empty
      icon="cloud-offline-outline" title="Não deu para carregar"
      text={error instanceof Error ? error.message : undefined}
      action={onRetry && { title: 'Tentar de novo', onPress: onRetry }}
    />
  );
}

export function Loading() {
  const t = useTheme();
  return <View style={styles.loading}><ActivityIndicator color={t.ink} accessibilityLabel="Carregando" /></View>;
}

/** Tela rolável com espaço para o teclado; `footer` fica fixo embaixo (caixa de comentário, botão de salvar). */
export function Screen({ children, footer, onRefresh, refreshing = false, top = false, padded = true }: {
  children: ReactNode; footer?: ReactNode; onRefresh?: () => void; refreshing?: boolean; top?: boolean; padded?: boolean;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior="padding" keyboardVerticalOffset={top ? 0 : insets.top + (Platform.OS === 'ios' ? 44 : 56)}
      style={[styles.flex, { backgroundColor: t.bg, paddingTop: top ? insets.top : 0 }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[padded && styles.padded, styles.column, { paddingBottom: footer ? space.xl : insets.bottom + space.xxl }]}
        refreshControl={onRefresh && <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={t.ink} />}>
        {children}
      </ScrollView>
      {footer && (
        <View style={[styles.footer, { backgroundColor: t.surface, borderColor: t.line, paddingBottom: insets.bottom + space.sm }]}>
          <View style={styles.column}>{footer}</View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[styles.card, { backgroundColor: t.surface }, style]}>{children}</View>;
}

export const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  centerText: { textAlign: 'center' },
  start: { alignSelf: 'flex-start' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  column: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  padded: { padding: space.lg, gap: space.lg },
  button: {
    minHeight: 48, borderRadius: radius.md, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: space.sm,
  },
  buttonSmall: { minHeight: 40, paddingHorizontal: space.md },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 38, paddingHorizontal: 14, borderRadius: radius.pill,
    borderWidth: 1,
  },
  segments: { flexDirection: 'row', borderBottomWidth: 1 },
  segment: { flex: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, paddingHorizontal: 4 },
  field: { gap: 6 },
  input: { minHeight: 48, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16 },
  multiline: { minHeight: 110, textAlignVertical: 'top' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 48 },
  track: { width: 50, height: 30, borderRadius: 15, padding: 3, justifyContent: 'center' },
  thumb: { width: 24, height: 24, borderRadius: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, borderBottomWidth: StyleSheet.hairlineWidth },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.md },
  notice: { borderRadius: radius.md, padding: space.md, gap: space.sm },
  empty: { alignItems: 'center', gap: space.md, paddingVertical: 40, paddingHorizontal: space.xl },
  loading: { padding: space.xxl, alignItems: 'center' },
  footer: { borderTopWidth: 1, paddingHorizontal: space.lg, paddingTop: space.sm },
  card: { borderRadius: radius.md, padding: space.lg, gap: space.md },
});
