// Logic tính toán thuần (không phụ thuộc React) để test được bằng Node.

// Số thập phân: chấp nhận cả "2,5" và "2.5". Trả null nếu nhập sai.
export function parseDecimal(text) {
  const s = String(text ?? '').trim().replace(/\s/g, '').replace(',', '.');
  return /^\d+(\.\d*)?$|^\.\d+$/.test(s) ? Number(s) : null;
}

// Tiền VNĐ là số nguyên nên dấu . , chỉ là phân cách hàng nghìn.
export function parseMoney(text) {
  const s = String(text ?? '').replace(/[\s.,đ]/g, '');
  return /^\d+$/.test(s) ? Number(s) : null;
}

export function formatNumber(n, digits = 0) {
  if (!Number.isFinite(n)) return '—';
  const [int, frac] = Math.abs(n).toFixed(digits).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const trimmed = frac?.replace(/0+$/, '');
  return (n < 0 ? '-' : '') + grouped + (trimmed ? ',' + trimmed : '');
}

export const formatMoney = (n) => formatNumber(Math.round(n)) + ' đ';

// "dd/mm/yyyy" <-> "yyyy-mm-dd" (dạng ISO sắp xếp được theo chuỗi)
export function parseDate(text) {
  const m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(String(text ?? '').trim());
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getDate() !== d || date.getMonth() !== mo - 1) return null; // vd 31/02
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
export const formatDate = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
export function todayText(now = new Date()) {
  const pad = (v) => String(v).padStart(2, '0');
  return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
}

// Tính tiền lũy tiến. tiers = [{ upTo: 100, price: 1901 }, ..., { upTo: null, price }]
export function tieredCost(usage, tiers, taxPercent = 0) {
  let cost = 0;
  let previous = 0;
  for (const { upTo, price } of tiers) {
    const top = upTo ?? Infinity;
    if (usage > previous) cost += (Math.min(usage, top) - previous) * price;
    previous = top;
  }
  return Math.round(cost * (1 + taxPercent / 100));
}

// Ghép từng chỉ số với kỳ trước để ra lượng tiêu thụ và tiền.
// Ưu tiên tiền trên hóa đơn thật (bill); nếu không có thì ước tính.
export function meterPeriods(readings, tiers, taxPercent) {
  const sorted = [...readings].sort((a, b) => a.date.localeCompare(b.date) || a.reading - b.reading);
  return sorted.map((r, i) => {
    const diff = i === 0 ? null : r.reading - sorted[i - 1].reading;
    const usage = diff !== null && diff >= 0 ? Math.round(diff * 1000) / 1000 : null;
    const estimated = usage === null ? null : tieredCost(usage, tiers, taxPercent);
    return { ...r, usage, invalid: diff !== null && diff < 0, cost: r.bill ?? estimated, isEstimate: r.bill == null };
  });
}

export const energyKwh = ({ watts, hours, days, quantity }) => (watts * hours * days * quantity) / 1000;

export function roomPlan({ length, width, height, doors, windows, waste }) {
  const floor = length * width;
  const perimeter = 2 * (length + width);
  const openings = doors * 0.9 * 2.1 + windows * 1.2 * 1.2; // cửa đi 0,9×2,1; cửa sổ 1,2×1,2
  const wall = Math.max(0, perimeter * height - openings);
  return {
    floor,
    perimeter,
    wall,
    flooring: floor * (1 + waste / 100),
    skirting: Math.max(0, perimeter - doors * 0.9),
  };
}

export function paintPlan({ area, coats, coverage, canSize, waste }) {
  const liters = ((area * coats) / coverage) * (1 + waste / 100);
  // trừ epsilon để 2.0000000001 không bị làm tròn lên 3
  return { liters, cans: Math.ceil(liters / canSize - 1e-9) };
}

export function tilePlan({ area, tileW, tileH, waste, perBox }) {
  const tileArea = (tileW * tileH) / 10000; // cm → m²
  const tiles = Math.ceil((area / tileArea) * (1 + waste / 100) - 1e-9);
  return { tiles, boxes: perBox ? Math.ceil(tiles / perBox) : null };
}

// Đơn vị cm. Thử đặt thẳng và xoay 90°; khe hở áp dụng hai bên, phía sau và phía trên.
export function fitCheck({ item, space, clearance = 0, door }) {
  const heightOk = item.h + clearance <= space.h;
  const test = (w, d) => heightOk && w + 2 * clearance <= space.w && d + clearance <= space.d;
  const straight = test(item.w, item.d);
  const rotated = test(item.d, item.w);
  let passesDoor = null;
  if (door) {
    // Lọt cửa nếu 2 cạnh nhỏ nhất của món đồ lọt khung cửa (chưa tính nghiêng chéo).
    const [a, b] = [item.w, item.d, item.h].sort((x, y) => x - y);
    const [c, d] = [door.w, door.h].sort((x, y) => x - y);
    passesDoor = a <= c && b <= d;
  }
  return { straight, rotated, heightOk, passesDoor };
}

// Gộp mọi khoản chi thành một danh sách, mới nhất trước.
export function expenseHistory(data) {
  const { settings } = data;
  const fromMeter = (kind, label) =>
    meterPeriods(data[kind], settings[kind].tiers, settings[kind].tax)
      .filter((p) => p.cost != null)
      .map((p) => ({ id: p.id, date: p.date, category: label, title: p.isEstimate ? `${label} (ước tính)` : label, amount: p.cost }));
  return [
    ...data.repair.filter((r) => r.cost).map((r) => ({ id: r.id, date: r.date, category: 'Sửa chữa', title: r.title, amount: r.cost })),
    ...fromMeter('electricity', 'Tiền điện'),
    ...fromMeter('water', 'Tiền nước'),
    ...data.expense.map((e) => ({ id: e.id, date: e.date, category: e.category, title: e.title, amount: e.amount })),
  ].sort((a, b) => b.date.localeCompare(a.date));
}
