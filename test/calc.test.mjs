import assert from 'node:assert/strict';
import test from 'node:test';
import * as c from '../src/lib/calc.js';
import { DEFAULT_SETTINGS, emptyData, normalizeData } from '../src/lib/data.js';

const { tiers } = DEFAULT_SETTINGS.electricity;

test('đọc số và ngày kiểu Việt Nam', () => {
  assert.equal(c.parseDecimal('2,5'), 2.5);
  assert.equal(c.parseDecimal('1.2.3'), null);
  assert.equal(c.parseDecimal('-1'), null);
  assert.equal(c.parseMoney('1.500.000'), 1500000);
  assert.equal(c.parseDate('5/1/2026'), '2026-01-05');
  assert.equal(c.parseDate('31/02/2026'), null);
  assert.equal(c.formatNumber(1234567.5, 2), '1.234.567,5');
});

test('tiền điện lũy tiến đúng ở ranh giới bậc', () => {
  assert.equal(c.tieredCost(0, tiers, 8), 0);
  assert.equal(c.tieredCost(100, tiers), 190100);
  assert.equal(c.tieredCost(101, tiers), 190100 + 2289);
  assert.equal(c.tieredCost(250, tiers), 100 * 1901 + 100 * 2289 + 50 * 2894);
  assert.equal(c.tieredCost(100, tiers, 8), 205308);
});

test('kỳ điện: mốc đầu, hóa đơn thật, chỉ số lùi', () => {
  const p = c.meterPeriods(
    [
      { id: 'c', date: '2026-03-01', reading: 150 },
      { id: 'a', date: '2026-01-01', reading: 100 },
      { id: 'b', date: '2026-02-01', reading: 200, bill: 250000 },
    ],
    tiers, 0,
  );
  assert.deepEqual(p.map((x) => [x.usage, x.cost, x.invalid]), [[null, null, false], [100, 250000, false], [null, null, true]]);
});

test('máy tính vật liệu', () => {
  assert.equal(c.energyKwh({ watts: 1000, hours: 8, days: 30, quantity: 1 }), 240);
  const room = c.roomPlan({ length: 4, width: 3, height: 3, doors: 1, windows: 0, waste: 10 });
  assert.equal(room.floor, 12);
  assert.ok(Math.abs(room.wall - 40.11) < 1e-9);
  assert.equal(c.paintPlan({ area: 50, coats: 2, coverage: 10, canSize: 5, waste: 0 }).cans, 2);
  assert.deepEqual(c.tilePlan({ area: 12, tileW: 60, tileH: 60, waste: 10, perBox: 4 }), { tiles: 37, boxes: 10 });
});

test('nội thất: xoay, chiều cao, lọt cửa', () => {
  const r = c.fitCheck({ item: { w: 100, d: 60, h: 180 }, space: { w: 70, d: 110, h: 200 }, clearance: 2, door: { w: 80, h: 200 } });
  assert.deepEqual(r, { straight: false, rotated: true, heightOk: true, passesDoor: true });
  assert.equal(c.fitCheck({ item: { w: 100, d: 90, h: 180 }, space: { w: 200, d: 200, h: 170 }, door: { w: 80, h: 200 } }).passesDoor, false);
});

test('lịch sử chi phí gộp các nguồn; khôi phục loại dữ liệu lạ', () => {
  const data = emptyData();
  data.repair = [{ id: '1', date: '2026-05-01', title: 'Sửa ống', cost: 300000 }];
  data.expense = [{ id: '2', date: '2026-06-01', title: 'Phí', category: 'Khác', amount: 50000 }];
  data.water = [{ id: '3', date: '2026-04-01', reading: 1 }, { id: '4', date: '2026-07-01', reading: 11 }];
  assert.deepEqual(c.expenseHistory(data).map((e) => e.amount), [115000, 50000, 300000]);
  assert.throws(() => normalizeData({ hello: 1 }));
  assert.deepEqual(normalizeData(JSON.parse(JSON.stringify(data))), data);
});
