// Một màn hình danh sách + form dùng chung cho: sửa chữa, đồ dùng, thông tin khẩn cấp, chi phí khác.
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Text, TextInput, View } from 'react-native';
import { formatDate, formatMoney, formatNumber, todayText } from '../../lib/calc';
import { useStore } from '../../lib/store';
import { Button, Card, colors, confirm, Fields, Muted, notify, readForm, Screen, Title } from '../../ui';

const EMERGENCY_TYPES = ['Điện / cầu dao', 'Nước / van khóa', 'Gas', 'Liên hệ', 'Khác'];
const EXPENSE_TYPES = ['Bảo trì', 'Vận hành', 'Mua sắm', 'Internet / phí', 'Khác'];

const MODULES = {
  repair: {
    title: 'Nhật ký sửa chữa',
    fields: [
      { key: 'date', label: 'Ngày', type: 'date' },
      { key: 'title', label: 'Hạng mục sửa chữa' },
      { key: 'vendor', label: 'Đơn vị / thợ sửa', optional: true },
      { key: 'phone', label: 'Số điện thoại', type: 'phone', optional: true },
      { key: 'cost', label: 'Chi phí (đ)', type: 'money', optional: true },
      { key: 'note', label: 'Ghi chú, bảo hành', type: 'multiline', optional: true },
    ],
    lines: (r) => [`${formatDate(r.date)}${r.vendor ? ' · ' + r.vendor : ''}`, r.cost != null && formatMoney(r.cost), r.note],
  },
  inventory: {
    title: 'Đồ dùng trong nhà',
    fields: [
      { key: 'title', label: 'Tên đồ dùng' },
      { key: 'quantity', label: 'Số lượng', type: 'number' },
      { key: 'location', label: 'Vị trí lưu trữ' },
      { key: 'note', label: 'Ghi chú', type: 'multiline', optional: true },
    ],
    lines: (r) => [`Số lượng: ${formatNumber(r.quantity, 2)} · ${r.location}`, r.note],
  },
  emergency: {
    title: 'Thông tin khẩn cấp',
    fields: [
      { key: 'category', label: 'Loại', type: 'choice', options: EMERGENCY_TYPES },
      { key: 'title', label: 'Tên (vd: Cầu dao tổng)' },
      { key: 'location', label: 'Vị trí', optional: true },
      { key: 'phone', label: 'Số điện thoại', type: 'phone', optional: true },
      { key: 'note', label: 'Hướng dẫn xử lý', type: 'multiline', optional: true },
    ],
    lines: (r) => [r.category, r.location && `📍 ${r.location}`, r.note],
  },
  expense: {
    title: 'Chi phí khác',
    fields: [
      { key: 'date', label: 'Ngày', type: 'date' },
      { key: 'category', label: 'Nhóm', type: 'choice', options: EXPENSE_TYPES },
      { key: 'title', label: 'Nội dung' },
      { key: 'amount', label: 'Số tiền (đ)', type: 'money' },
    ],
    lines: (r) => [`${formatDate(r.date)} · ${r.category}`, formatMoney(r.amount)],
  },
};

// Đưa bản ghi về dạng chuỗi để điền vào form
const toForm = (fields, record) =>
  Object.fromEntries(fields.map((f) => {
    const v = record[f.key];
    if (v == null) return [f.key, ''];
    if (f.type === 'date') return [f.key, formatDate(v)];
    return [f.key, f.type === 'number' ? String(v).replace('.', ',') : String(v)];
  }));

export default function ListScreen() {
  const { type } = useLocalSearchParams();
  const config = MODULES[type];
  const { data, upsert, remove } = useStore();
  const [form, setForm] = useState(null); // null = đang xem danh sách
  const [query, setQuery] = useState('');
  if (!config) return null;

  const startNew = () => setForm({ values: { date: todayText(), category: config.fields.find((f) => f.type === 'choice')?.options[0] } });
  const save = () => {
    const { record, errors } = readForm(config.fields, form.values);
    if (errors.length) return notify('Kiểm tra lại', errors.join(', '));
    upsert(type, { ...record, id: form.id });
    setForm(null);
  };

  const needle = query.trim().toLowerCase();
  const records = data[type]
    .filter((r) => !needle || config.fields.some((f) => String(r[f.key] ?? '').toLowerCase().includes(needle)))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || String(a.title ?? '').localeCompare(String(b.title ?? '')));

  return (
    <Screen>
      <Stack.Screen options={{ title: config.title }} />
      {form ? (
        <Card>
          <Title>{form.id ? 'Sửa' : 'Thêm mới'}</Title>
          <Fields fields={config.fields} values={form.values} onChange={(k, v) => setForm((f) => ({ ...f, values: { ...f.values, [k]: v } }))} />
          <Button label="Lưu" onPress={save} />
          <Button label="Hủy" kind="outline" onPress={() => setForm(null)} />
          {form.id && <Button label="Xóa" kind="danger" onPress={() => confirm('Xóa mục này?', () => { remove(type, form.id); setForm(null); })} />}
        </Card>
      ) : (
        <>
          <Button label="+ Thêm mới" onPress={startNew} />
          <TextInput accessibilityLabel="Tìm kiếm" placeholder="Tìm kiếm…" placeholderTextColor={colors.muted} value={query} onChangeText={setQuery} style={{ backgroundColor: '#fff', borderRadius: 8, padding: 10, color: colors.text }} />
          {records.length === 0 && <Muted>{needle ? 'Không tìm thấy.' : 'Chưa có dữ liệu.'}</Muted>}
          {records.map((r) => (
            <Card key={r.id}>
              <Title>{r.title}</Title>
              {config.lines(r).filter(Boolean).map((line, i) => <Text key={i} style={{ color: colors.text }}>{line}</Text>)}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button label="Sửa" kind="outline" onPress={() => setForm({ id: r.id, values: toForm(config.fields, r) })} />
                {!!r.phone && <Button label={`Gọi ${r.phone}`} onPress={() => Linking.openURL(`tel:${r.phone.replace(/[^\d+*#]/g, '')}`).catch(() => notify('Không gọi được', r.phone))} />}
              </View>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
