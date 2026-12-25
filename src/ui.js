// Các thành phần giao diện dùng chung.
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { parseDate, parseDecimal, parseMoney } from './lib/calc';

export const colors = { primary: '#0f766e', bg: '#f1f5f9', card: '#fff', text: '#0f172a', muted: '#64748b', danger: '#b91c1c', ok: '#15803d', border: '#cbd5e1' };

export function Screen({ children }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export const Card = ({ children }) => <View style={styles.card}>{children}</View>;
export const Title = ({ children }) => <Text style={styles.title}>{children}</Text>;
export const Muted = ({ children }) => <Text style={{ color: colors.muted }}>{children}</Text>;

export function Button({ label, onPress, kind = 'primary' }) {
  const solid = kind === 'primary';
  const tint = kind === 'danger' ? colors.danger : colors.primary;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.button, { backgroundColor: solid ? tint : 'transparent', borderColor: tint, opacity: pressed ? 0.6 : 1 }]}>
      <Text style={{ color: solid ? '#fff' : tint, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function Chips({ options, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((option) => {
        const active = option === value;
        return (
          <Pressable key={option} accessibilityRole="button" onPress={() => onChange(option)} style={[styles.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
            <Text style={{ color: active ? '#fff' : colors.text }}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// field = { key, label, type: text|multiline|money|number|date|choice, options, optional }
export function Fields({ fields, values, onChange }) {
  return fields.map((f) => (
    <View key={f.key} style={{ gap: 4 }}>
      <Text style={{ color: colors.muted, fontSize: 13 }}>{f.label}{f.optional ? ' (tùy chọn)' : ''}</Text>
      {f.type === 'choice' ? (
        <Chips options={f.options} value={values[f.key]} onChange={(v) => onChange(f.key, v)} />
      ) : (
        <TextInput
          accessibilityLabel={f.label}
          style={[styles.input, f.type === 'multiline' && { minHeight: 80, textAlignVertical: 'top' }]}
          value={values[f.key] ?? ''}
          onChangeText={(v) => onChange(f.key, v)}
          multiline={f.type === 'multiline'}
          keyboardType={f.type === 'money' ? 'number-pad' : f.type === 'number' ? 'decimal-pad' : f.type === 'phone' ? 'phone-pad' : 'default'}
          placeholder={f.type === 'date' ? 'ngày/tháng/năm' : ''}
          placeholderTextColor={colors.muted}
        />
      )}
    </View>
  ));
}

// Đổi chuỗi người dùng nhập thành giá trị đúng kiểu; ô sai được liệt kê trong errors.
export function readForm(fields, values) {
  const record = {};
  const errors = [];
  const parsers = { money: parseMoney, number: parseDecimal, date: parseDate };
  for (const f of fields) {
    const raw = String(values[f.key] ?? '').trim();
    if (!raw) {
      if (!f.optional) errors.push(f.label);
      record[f.key] = parsers[f.type] ? null : '';
      continue;
    }
    record[f.key] = parsers[f.type] ? parsers[f.type](raw) : raw;
    if (record[f.key] === null) errors.push(f.label);
  }
  return { record, errors };
}

// Alert nhiều nút không chạy trên web nên dùng hộp thoại của trình duyệt ở đó.
export function notify(title, message) {
  if (Platform.OS === 'web') globalThis.alert(`${title}\n${message}`);
  else Alert.alert(title, message);
}
export function confirm(message, onYes) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm(message)) onYes();
    return;
  }
  Alert.alert('Xác nhận', message, [{ text: 'Hủy', style: 'cancel' }, { text: 'Đồng ý', style: 'destructive', onPress: onYes }]);
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 12, padding: 14, gap: 8 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 9, fontSize: 16, color: colors.text, backgroundColor: '#fff' },
  button: { borderWidth: 1, borderRadius: 8, paddingVertical: 11, paddingHorizontal: 14, alignItems: 'center' },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12 },
});
