// Các máy tính: điện năng, phòng, sơn, gạch, kiểm tra nội thất. Kết quả cập nhật ngay khi nhập.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { energyKwh, fitCheck, formatMoney, formatNumber, meterPeriods, paintPlan, roomPlan, tieredCost, tilePlan } from '../../lib/calc';
import { useStore } from '../../lib/store';
import { Button, Card, colors, Fields, Muted, readForm, Screen, Title } from '../../ui';

const num = (key, label, initial, extra) => ({ key, label, type: 'number', initial, ...extra });
const money = (key, label, extra) => ({ key, label, type: 'money', optional: true, ...extra });
const n2 = (v) => formatNumber(v, 2);
const yesNo = (ok) => (ok ? '✅ Vừa' : '❌ Không vừa');

const CALCULATORS = {
  energy: {
    title: 'Điện năng thiết bị',
    fields: [
      num('watts', 'Công suất (W)'),
      num('hours', 'Số giờ dùng mỗi ngày', '8'),
      num('days', 'Số ngày trong tháng', '30'),
      num('quantity', 'Số thiết bị', '1'),
      num('base', 'Điện nhà đang dùng mỗi tháng, chưa tính thiết bị này (kWh)', '', { optional: true }),
    ],
    check: (v) => v.hours > 24 && 'Một ngày tối đa 24 giờ.',
    result: (v, { settings }) => {
      const kwh = energyKwh(v);
      const { tiers, tax } = settings.electricity;
      // Giá lũy tiến: tiền tăng thêm = tiền(nền + thiết bị) - tiền(nền)
      const base = v.base ?? 0;
      const cost = tieredCost(base + kwh, tiers, tax) - tieredCost(base, tiers, tax);
      return [['Điện năng mỗi tháng', `${n2(kwh)} kWh`], ['Tiền điện tăng thêm', formatMoney(cost)]];
    },
  },
  room: {
    title: 'Phòng & vật liệu',
    fields: [
      num('length', 'Chiều dài (m)'), num('width', 'Chiều rộng (m)'), num('height', 'Chiều cao (m)', '3'),
      num('doors', 'Số cửa đi (0,9 × 2,1 m)', '1'), num('windows', 'Số cửa sổ (1,2 × 1,2 m)', '1'),
      num('waste', 'Hao hụt (%)', '10'),
    ],
    result: (v) => {
      const r = roomPlan(v);
      return [
        ['Diện tích sàn / trần', `${n2(r.floor)} m²`],
        ['Chu vi', `${n2(r.perimeter)} m`],
        ['Diện tích tường (đã trừ cửa)', `${n2(r.wall)} m²`],
        ['Vật liệu lát sàn cần mua', `${n2(r.flooring)} m²`],
        ['Len chân tường', `${n2(r.skirting)} m`],
        ['Keo dán gạch sàn (~5 kg/m²)', `${formatNumber(Math.ceil(r.floor * 5))} kg`],
        ['Bột trét tường + trần (~1 kg/m²)', `${formatNumber(Math.ceil(r.wall + r.floor))} kg`],
      ];
    },
    // Chuyển diện tích sang máy tính sơn / gạch
    actions: (v) => {
      const r = roomPlan(v);
      return [
        ['Tính sơn tường + trần', { pathname: '/calc/paint', params: { area: (r.wall + r.floor).toFixed(2) } }],
        ['Tính gạch lát sàn', { pathname: '/calc/tile', params: { area: r.floor.toFixed(2) } }],
      ];
    },
  },
  paint: {
    title: 'Tính sơn',
    fields: [
      num('area', 'Diện tích cần sơn (m²)'), num('coats', 'Số lớp', '2'),
      num('coverage', 'Độ phủ (m²/lít/lớp, xem trên thùng)', '10'), num('canSize', 'Dung tích thùng (lít)', '5'),
      num('waste', 'Hao hụt (%)', '10'), money('price', 'Giá một thùng (đ)'),
    ],
    check: (v) => (!v.coverage || !v.canSize) && 'Độ phủ và dung tích thùng phải lớn hơn 0.',
    result: (v) => {
      const p = paintPlan(v);
      return [['Lượng sơn', `${n2(p.liters)} lít`], ['Số thùng cần mua', formatNumber(p.cans)], v.price != null && ['Tiền sơn', formatMoney(p.cans * v.price)]];
    },
  },
  tile: {
    title: 'Tính gạch',
    fields: [
      num('area', 'Diện tích lát / ốp (m²)'), num('tileW', 'Gạch rộng (cm)', '60'), num('tileH', 'Gạch dài (cm)', '60'),
      num('waste', 'Hao hụt, cắt gạch (%)', '10'), num('perBox', 'Số viên mỗi hộp', '4', { optional: true }),
      money('price', 'Giá một hộp (đ)'),
    ],
    check: (v) => (!v.tileW || !v.tileH) && 'Kích thước gạch phải lớn hơn 0.',
    result: (v) => {
      const t = tilePlan(v);
      return [['Số viên gạch', formatNumber(t.tiles)], t.boxes != null && ['Số hộp', formatNumber(t.boxes)], t.boxes != null && v.price != null && ['Tiền gạch', formatMoney(t.boxes * v.price)]];
    },
  },
  fit: {
    title: 'Nội thất có vừa?',
    fields: [
      num('iw', 'Món đồ: rộng (cm)'), num('id', 'Món đồ: sâu (cm)'), num('ih', 'Món đồ: cao (cm)'),
      num('sw', 'Vị trí đặt: rộng (cm)'), num('sd', 'Vị trí đặt: sâu (cm)'), num('sh', 'Vị trí đặt: cao (cm)'),
      num('clearance', 'Khe hở chừa mỗi phía (cm)', '2'),
      num('dw', 'Cửa vào: rộng (cm)', '', { optional: true }), num('dh', 'Cửa vào: cao (cm)', '', { optional: true }),
    ],
    result: (v) => {
      const r = fitCheck({
        item: { w: v.iw, d: v.id, h: v.ih },
        space: { w: v.sw, d: v.sd, h: v.sh },
        clearance: v.clearance,
        door: v.dw && v.dh ? { w: v.dw, h: v.dh } : null,
      });
      return [
        ['Đặt thẳng', yesNo(r.straight)],
        ['Xoay ngang 90°', yesNo(r.rotated)],
        !r.heightOk && ['Lý do', 'Món đồ quá cao so với vị trí'],
        r.passesDoor != null && ['Khiêng qua cửa', r.passesDoor ? '✅ Lọt' : '❌ Không lọt (thử tháo rời)'],
      ];
    },
  },
};

export default function CalcScreen() {
  const { type } = useLocalSearchParams();
  // key: đổi loại máy tính thì làm mới form
  return CALCULATORS[type] ? <Calculator key={type} config={CALCULATORS[type]} type={type} /> : null;
}

function Calculator({ config, type }) {
  const params = useLocalSearchParams();
  const { data } = useStore();
  const [values, setValues] = useState(() => {
    const initial = Object.fromEntries(config.fields.map((f) => [f.key, params[f.key] ?? f.initial ?? '']));
    if (type === 'energy') {
      // Gợi ý mức dùng nền từ kỳ điện gần nhất
      const { tiers, tax } = data.settings.electricity;
      const last = meterPeriods(data.electricity, tiers, tax).reverse().find((p) => p.usage != null);
      if (last) initial.base = String(last.usage);
    }
    return initial;
  });

  const { record, errors } = readForm(config.fields, values);
  const problem = errors.length ? null : config.check?.(record);
  const ready = !errors.length && !problem;

  return (
    <Screen>
      <Stack.Screen options={{ title: config.title }} />
      <Card>
        <Fields fields={config.fields} values={values} onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))} />
      </Card>
      <Card>
        <Title>Kết quả</Title>
        {problem ? <Text style={{ color: colors.danger }}>{problem}</Text> : null}
        {errors.length ? <Muted>Còn thiếu hoặc sai: {errors.join(', ')}</Muted> : null}
        {ready && config.result(record, data).filter(Boolean).map(([label, value]) => (
          <Text key={label} style={{ color: colors.text }}>{label}: <Text style={{ fontWeight: '700' }}>{value}</Text></Text>
        ))}
      </Card>
      {ready && config.actions?.(record).map(([label, href]) => <Button key={label} label={label} kind="outline" onPress={() => router.push(href)} />)}
      <Muted>Kết quả là ước tính, nên đối chiếu với thợ hoặc nhà sản xuất trước khi mua.</Muted>
    </Screen>
  );
}
