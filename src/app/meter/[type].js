// Theo dõi chỉ số điện / nước.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { formatDate, formatMoney, formatNumber, meterPeriods, todayText } from '../../lib/calc';
import { useStore } from '../../lib/store';
import { Button, Card, colors, confirm, Fields, Muted, notify, readForm, Screen, Title } from '../../ui';

const METERS = {
  electricity: { title: 'Chỉ số điện', unit: 'kWh' },
  water: { title: 'Chỉ số nước', unit: 'm³' },
};

export default function MeterScreen() {
  const { type } = useLocalSearchParams();
  const meter = METERS[type];
  const { data, upsert, remove } = useStore();
  const [values, setValues] = useState({ date: todayText() });
  const [editId, setEditId] = useState(undefined);
  if (!meter) return null;

  const fields = [
    { key: 'date', label: 'Ngày ghi', type: 'date' },
    { key: 'reading', label: `Chỉ số trên đồng hồ (${meter.unit})`, type: 'number' },
    { key: 'bill', label: 'Tiền thực trả theo hóa đơn (đ)', type: 'money', optional: true },
  ];
  const { tiers, tax } = data.settings[type];
  const periods = meterPeriods(data[type], tiers, tax).reverse();

  const reset = () => { setValues({ date: todayText() }); setEditId(undefined); };
  const save = () => {
    const { record, errors } = readForm(fields, values);
    if (errors.length) return notify('Kiểm tra lại', errors.join(', '));
    upsert(type, { ...record, id: editId });
    reset();
  };
  const edit = (p) => {
    setEditId(p.id);
    setValues({ date: formatDate(p.date), reading: String(p.reading).replace('.', ','), bill: p.bill == null ? '' : String(p.bill) });
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: meter.title }} />
      <Card>
        <Title>{editId ? 'Sửa chỉ số' : 'Ghi chỉ số mới'}</Title>
        <Fields fields={fields} values={values} onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))} />
        <Button label="Lưu" onPress={save} />
        {editId && <Button label="Hủy sửa" kind="outline" onPress={reset} />}
        {editId && <Button label="Xóa" kind="danger" onPress={() => confirm('Xóa chỉ số này?', () => { remove(type, editId); reset(); })} />}
      </Card>
      <Muted>Mỗi lần ghi được tính là một kỳ hóa đơn (khoảng 1 tháng). Tiền ước tính đã gồm thuế/phí {formatNumber(tax, 2)}%.</Muted>
      <Button label="Sửa đơn giá" kind="outline" onPress={() => router.push('/settings')} />
      {periods.map((p) => (
        <Card key={p.id}>
          <Title>{formatDate(p.date)} · {formatNumber(p.reading, 2)} {meter.unit}</Title>
          {p.invalid ? (
            <Text style={{ color: colors.danger }}>Chỉ số nhỏ hơn kỳ trước. Kiểm tra lại, hoặc đồng hồ vừa được thay.</Text>
          ) : p.usage == null ? (
            <Muted>Chỉ số đầu tiên, dùng làm mốc.</Muted>
          ) : (
            <Text style={{ color: colors.text }}>Tiêu thụ {formatNumber(p.usage, 2)} {meter.unit}</Text>
          )}
          {p.cost != null && <Text style={{ color: colors.primary, fontWeight: '700' }}>{formatMoney(p.cost)}{p.isEstimate ? ' (ước tính)' : ''}</Text>}
          <Button label="Sửa" kind="outline" onPress={() => edit(p)} />
        </Card>
      ))}
    </Screen>
  );
}
