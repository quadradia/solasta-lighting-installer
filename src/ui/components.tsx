import type { ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../core/api/client'
import { colors, radius, space, statusColor } from './theme'

export function AppText({ style, muted, size = 16, bold, ...rest }: TextProps & { muted?: boolean; size?: number; bold?: boolean }) {
  return (
    <Text
      style={[{ color: muted ? colors.textMuted : colors.text, fontSize: size, fontWeight: bold ? '700' : '400' }, style]}
      {...rest}
    />
  )
}

/** A scrolling page with pull-to-refresh. */
export function Screen({
  children,
  onRefresh,
  refreshing = false,
}: {
  children: ReactNode
  onRefresh?: () => void
  refreshing?: boolean
}) {
  return (
    <SafeAreaView style={styles.safe} edges={['left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  )
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: ViewStyle; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.card, style, pressed && styles.pressed]}>
        {children}
      </Pressable>
    )
  }
  return <View style={[styles.card, style]}>{children}</View>
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <AppText bold size={13} muted style={styles.sectionTitle}>
      {children}
    </AppText>
  )
}

export function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <View style={styles.row}>
      <AppText muted size={14}>
        {label}
      </AppText>
      {typeof value === 'string' ? <AppText size={14}>{value}</AppText> : value}
    </View>
  )
}

export function Badge({ status, text }: { status: string; text?: string }) {
  const color = statusColor(status)
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <AppText size={12} bold style={{ color }}>
        {text ?? status}
      </AppText>
    </View>
  )
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  busy,
}: {
  title: string
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'danger'
  disabled?: boolean
  busy?: boolean
}) {
  const background = variant === 'primary' ? colors.primary : variant === 'danger' ? colors.danger : colors.muted
  const textColor = variant === 'primary' ? colors.primaryText : colors.text
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: background }, (disabled || busy) && styles.disabled, pressed && styles.pressed]}
    >
      {busy ? <ActivityIndicator color={textColor} /> : <AppText bold style={{ color: textColor }}>{title}</AppText>}
    </Pressable>
  )
}

/** Choose one of a few options (day outcome, who the day is for). */
export function Choice<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <View style={styles.choice}>
      {options.map((option) => {
        const selected = option.value === value
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.choiceItem, selected && styles.choiceSelected]}
          >
            <AppText size={14} bold={selected} style={selected ? { color: colors.primaryText } : undefined}>
              {option.label}
            </AppText>
          </Pressable>
        )
      })}
    </View>
  )
}

export function Field({ label, error, hint, ...input }: TextInputProps & { label: string; error?: string; hint?: string }) {
  return (
    <View style={styles.field}>
      <AppText size={14} bold>
        {label}
      </AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, error ? { borderColor: colors.danger } : null, input.multiline ? styles.multiline : null]}
        {...input}
      />
      {error ? (
        <AppText size={13} style={{ color: colors.danger }}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText size={13} muted>
          {hint}
        </AppText>
      ) : null}
    </View>
  )
}

export function Loading({ text = 'Loading…' }: { text?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.primary} />
      <AppText muted>{text}</AppText>
    </View>
  )
}

/** An API failure, with the ids the office needs to look it up. */
export function ErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const apiError = error instanceof ApiError ? error : null
  const message = apiError ? apiError.details.join('\n') : error instanceof Error ? error.message : 'Something went wrong.'
  return (
    <Card style={{ borderColor: colors.danger }}>
      <AppText>{message}</AppText>
      {apiError?.errorId || apiError?.traceId ? (
        <AppText size={12} muted selectable>
          {[apiError.errorId && `Error ID ${apiError.errorId}`, apiError.traceId && `Trace ID ${apiError.traceId}`].filter(Boolean).join(' · ')}
        </AppText>
      ) : null}
      {onRetry ? <Button title="Try again" variant="secondary" onPress={onRetry} /> : null}
    </Card>
  )
}

export function Empty({ text }: { text: string }) {
  return (
    <AppText muted style={{ textAlign: 'center', marginTop: space.xl }}>
      {text}
    </AppText>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
  card: { backgroundColor: colors.card, borderRadius: radius, borderWidth: 1, borderColor: colors.border, padding: space.lg, gap: space.sm },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.5 },
  sectionTitle: { textTransform: 'uppercase', letterSpacing: 0.8, marginTop: space.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  badge: { borderWidth: 1, borderRadius: 999, paddingHorizontal: space.sm, paddingVertical: 2, alignSelf: 'flex-start' },
  button: { minHeight: 48, borderRadius: radius, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  choice: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  choiceItem: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.lg, borderRadius: radius, backgroundColor: colors.muted, borderWidth: 1, borderColor: colors.border },
  choiceSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  field: { gap: space.xs },
  input: { minHeight: 48, borderRadius: radius, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.muted, color: colors.text, paddingHorizontal: space.md, fontSize: 16 },
  multiline: { minHeight: 96, paddingTop: space.md, textAlignVertical: 'top' },
  center: { alignItems: 'center', gap: space.sm, padding: space.xl },
})
