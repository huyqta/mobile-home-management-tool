// Cấu trúc dữ liệu và giá mặc định.
export const DEFAULT_SETTINGS = {
  electricity: {
    // Sinh hoạt 5 bậc từ 01/11/2026 (QĐ 2892/QĐ-BCT), chưa VAT
    tiers: [
      { upTo: 100, price: 1901 },
      { upTo: 200, price: 2289 },
      { upTo: 400, price: 2894 },
      { upTo: 700, price: 3456 },
      { upTo: null, price: 3844 },
    ],
    tax: 8,
  },
  // Giá nước khác nhau theo địa phương: đây chỉ là số ví dụ, hãy sửa theo hóa đơn
  water: { tiers: [{ upTo: null, price: 10000 }], tax: 15 },
};

export const COLLECTIONS = ['repair', 'inventory', 'emergency', 'electricity', 'water', 'expense'];

export const emptyData = () => ({
  ...Object.fromEntries(COLLECTIONS.map((key) => [key, []])),
  settings: DEFAULT_SETTINGS,
});

// Dùng khi đọc dữ liệu đã lưu hoặc khi khôi phục bản sao lưu.
export function normalizeData(raw) {
  if (!raw || typeof raw !== 'object' || !COLLECTIONS.some((k) => Array.isArray(raw[k]))) {
    throw new Error('Không phải dữ liệu của ứng dụng');
  }
  const data = emptyData();
  for (const key of COLLECTIONS) {
    if (Array.isArray(raw[key])) data[key] = raw[key].filter((r) => r && typeof r === 'object' && r.id);
  }
  for (const key of ['electricity', 'water']) {
    const s = raw.settings?.[key];
    if (Array.isArray(s?.tiers) && s.tiers.length) data.settings = { ...data.settings, [key]: s };
  }
  return data;
}
