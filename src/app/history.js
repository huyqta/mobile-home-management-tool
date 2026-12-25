import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { expenseHistory, formatDate, formatMoney } from '../lib/calc';
import { useStore } from '../lib/store';
import { Button, Card, Chips, colors, Muted, Screen, Title } from '../ui';

const Row = ({ label, value }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
    <Text style={{ color: colors.text, flex: 1 }}>{label}</Text>
    <Text style={{ color: colors.text, fontWeight: '600' }}>{value}</Text>
  </View>
);

export default function History() {
  const { data } = useStore();
  const all = expenseHistory(data);
  const years = ['Tất cả', ...new Set(all.map((e) => e.date.slice(0, 4)))];
  const [year, setYear] = useState('Tất cả');
  const items = year === 'Tất cả' ? all : all.filter((e) => e.date.startsWith(year));

  const totals = {};
  for (const e of items) totals[e.category] = (totals[e.category] ?? 0) + e.amount;

  return (
    <Screen>
      <Button label="+ Chi phí khác" onPress={() => router.push('/list/expense')} />
      <Chips options={years} value={year} onChange={setYear} />
      <Card>
        <Title>Tổng: {formatMoney(items.reduce((sum, e) => sum + e.amount, 0))}</Title>
        {Object.entries(totals).map(([category, amount]) => <Row key={category} label={category} value={formatMoney(amount)} />)}
      </Card>
      {items.length === 0 && <Muted>Chưa có khoản chi nào. Chi phí sửa chữa, điện, nước sẽ tự xuất hiện ở đây.</Muted>}
      {items.map((e) => (
        <Card key={`${e.category}-${e.id}`}>
          <Row label={e.title} value={formatMoney(e.amount)} />
          <Muted>{formatDate(e.date)} · {e.category}</Muted>
        </Card>
      ))}
    </Screen>
  );
}
