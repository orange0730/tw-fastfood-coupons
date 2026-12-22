import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dedupeByKey, isNotPromo, parseEventPeriod, parsePrice } from './parse';

test('售價不會誤抓「現省」「加購」金額', () => {
  assert.deepEqual(parsePrice('頂呱呱黑五下殺！炸雞、呱呱包一次吃齊，66折現省232元，人氣單點51折起，享50元無限加購！'), {});
  assert.equal(parsePrice('9塊炸雞桶399元，再送85折優惠券').price, 399);
  assert.deepEqual(parsePrice('雙11優惠開炸！8塊狂歡桶359元起'), { price: 359, from: true });
  assert.deepEqual(parsePrice('組合價最低$79起！'), { price: 79, from: true });
  assert.equal(parsePrice('滿$350贈麥克鷄塊').price, undefined);
});

test('讀取官方公布的活動期間', () => {
  assert.deepEqual(parseEventPeriod('活動時間：2026.12.21(一)－2026.12.25(五) 票券時間：2027.01.01(五)－2027.01.31(日)'), {
    start: '2026-12-21',
    end: '2026-12-25',
  });
  assert.deepEqual(parseEventPeriod('活動日期：2026.11.16(一) ~平日午後限定'), { start: '2026-11-16', end: undefined });
  assert.deepEqual(parseEventPeriod('沒有日期'), {});
});

test('公司公告不算優惠', () => {
  for (const t of ['職場霸凌防治措施、申訴及懲戒處理規範', '安心食品服務股份有限公司聲明稿-0707', '人資系統招標公告', '多元支付'])
    assert.ok(isNotPromo(t), t);
  for (const t of ['2026聖誕歡聚', '2026 MOS歲末感恩祭', '副食買A送B / $69起']) assert.ok(!isNotPromo(t), t);
});

test('同一商品只留一筆並合併標籤', () => {
  const out = dedupeByKey([
    { key: '1', tags: ['外帶'] },
    { key: '2', tags: [] },
    { key: '1', tags: ['APP 專屬', '外帶'] },
  ]);
  assert.deepEqual(out, [
    { key: '1', tags: ['外帶', 'APP 專屬'] },
    { key: '2', tags: [] },
  ]);
});
