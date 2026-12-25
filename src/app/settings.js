// Đơn giá điện nước và sao lưu dữ liệu.
import { useState } from 'react';
import { Share, Text } from 'react-native';
import { formatNumber } from '../lib/calc';
import { DEFAULT_SETTINGS, normalizeData } from '../lib/data';
import { useStore } from '../lib/store';
import { Button, Card, colors, confirm, Fields, Muted, notify, readForm, Screen, Title } from '../ui';

const toRows = ({ tiers, tax }) => ({
  tax: String(tax).replace('.', ','),
  tiers: tiers.map((t) => ({ upTo: t.upTo == null ? '' : String(t.upTo), price: String(t.price) })),
});

function TariffEditor({ type, title, unit }) {
  const { data, saveSettings } = useStore();
  const [draft, setDraft] = useState(() => toRows(data.settings[type]));
  const setTier = (i, key, v) => setDraft((d) => ({ ...d, tiers: d.tiers.map((t, j) => (j === i ? { ...t, [key]: v } : t)) }));
  const last = draft.tiers.length - 1;

  const save = () => {
    const tax = readForm([{ key: 'tax', label: 'Thuế/phí', type: 'number' }], draft);
    const tiers = draft.tiers.map((t, i) => readForm([
      { key: 'upTo', label: 'Mức', type: 'number', optional: i === last },
      { key: 'price', label: 'Giá', type: 'money' },
    ], t));
    const rows = tiers.map((t, i) => ({ ...t.record, upTo: i === last ? null : t.record.upTo }));
    const increasing = rows.every((r, i) => i === last || r.upTo > (i ? rows[i - 1].upTo : 0));
    if (tax.errors.length || tiers.some((t) => t.errors.length) || !increasing) {
      return notify('Kiểm tra lại', 'Nhập đủ số; mức của bậc sau phải lớn hơn bậc trước.');
    }
    saveSettings(type, { tiers: rows, tax: tax.record.tax });
    notify('Đã lưu', title);
  };

  return (
    <Card>
      <Title>{title}</Title>
      {draft.tiers.map((t, i) => (
        <Card key={i}>
          <Text style={{ color: colors.text, fontWeight: '600' }}>Bậc {i + 1}{i === last ? ' (phần còn lại)' : ''}</Text>
          <Fields
            fields={[
              ...(i < last ? [{ key: 'upTo', label: `Đến mức (${unit})`, type: 'number' }] : []),
              { key: 'price', label: `Đơn giá (đ/${unit})`, type: 'money' },
            ]}
            values={t}
            onChange={(k, v) => setTier(i, k, v)}
          />
        </Card>
      ))}
      <Button label="+ Thêm bậc" kind="outline" onPress={() => setDraft((d) => ({ ...d, tiers: [...d.tiers.slice(0, -1), { upTo: '', price: '' }, d.tiers[last]] }))} />
      {last > 0 && <Button label="− Bớt một bậc" kind="outline" onPress={() => setDraft((d) => ({ ...d, tiers: [...d.tiers.slice(0, -2), d.tiers[last]] }))} />}
      <Fields fields={[{ key: 'tax', label: 'Thuế và phụ phí (%)', type: 'number' }]} values={draft} onChange={(k, v) => setDraft((d) => ({ ...d, [k]: v }))} />
      <Button label="Lưu đơn giá" onPress={save} />
      <Button label="Về mặc định" kind="outline" onPress={() => { saveSettings(type, DEFAULT_SETTINGS[type]); setDraft(toRows(DEFAULT_SETTINGS[type])); }} />
    </Card>
  );
}

export default function Settings() {
  const { data, replaceAll } = useStore();
  const [backup, setBackup] = useState('');
  const [version, setVersion] = useState(0); // đổi key để nạp lại form giá sau khi khôi phục

  const exportData = () => Share.share({ message: JSON.stringify(data) }).catch((e) => notify('Không chia sẻ được', e.message));
  const restore = () => {
    let next;
    try {
      next = normalizeData(JSON.parse(backup));
    } catch {
      return notify('Không khôi phục được', 'Nội dung dán vào không đúng định dạng sao lưu.');
    }
    confirm('Dữ liệu hiện tại sẽ bị thay thế. Tiếp tục?', () => {
      replaceAll(next);
      setBackup('');
      setVersion((v) => v + 1);
      notify('Xong', 'Đã khôi phục dữ liệu.');
    });
  };

  return (
    <Screen>
      <Muted>Điện: mặc định là biểu 5 bậc từ 01/11/2026, VAT {formatNumber(DEFAULT_SETTINGS.electricity.tax)}%. Nước: số ví dụ, hãy sửa theo hóa đơn nhà bạn.</Muted>
      <TariffEditor key={`e${version}`} type="electricity" title="Giá điện" unit="kWh" />
      <TariffEditor key={`w${version}`} type="water" title="Giá nước" unit="m³" />
      <Card>
        <Title>Sao lưu dữ liệu</Title>
        <Muted>Dữ liệu chỉ nằm trên máy này. Gỡ ứng dụng là mất, nên hãy xuất bản sao định kỳ.</Muted>
        <Button label="Xuất bản sao lưu" onPress={exportData} />
        <Fields fields={[{ key: 'backup', label: 'Dán bản sao lưu để khôi phục', type: 'multiline' }]} values={{ backup }} onChange={(_, v) => setBackup(v)} />
        <Button label="Khôi phục" kind="danger" onPress={restore} />
      </Card>
    </Screen>
  );
}
