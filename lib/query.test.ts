import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Coupon, CrawlMeta } from '../types/coupon';
import { DEFAULT_FILTERS, parseFilters, toSearch } from './filters';
import { guessPeople } from './people';
import { queryCoupons, staleBrands } from './query';

const mk = (id: string, o: Partial<Coupon> = {}): Coupon => ({
  id,
  brand: 'kfc',
  title: id,
  tags: [],
  endDate: '2026-12-29',
  endDateEstimated: true,
  sourceUrl: '',
  updatedAt: '',
  firstSeen: '2026-12-01',
  ...o,
});
const today = '2026-12-22';
const ids = (l: { id: string }[]) => l.map((c) => c.id).join();

test('價格排序：沒有標價的排最後；預算不含沒標價的', () => {
  const all = [mk('none'), mk('b', { discountPrice: 200 }), mk('a', { discountPrice: 99 }), mk('none2')];
  assert.equal(ids(queryCoupons(all, { sort: 'price', today })), 'a,b,none,none2');
  assert.equal(ids(queryCoupons(all, { budget: 100, today })), 'a');
});

test('推薦排序：常吃品牌 → 正常來源 → 快截止 → 新上架', () => {
  const all = [
    mk('stale', { brand: 'mos' }),
    mk('old'),
    mk('new', { firstSeen: today }),
    mk('soon', { endDate: '2026-12-25', endDateEstimated: undefined }),
    mk('fav', { brand: 'tkk' }),
  ];
  assert.equal(ids(queryCoupons(all, { today, favBrands: ['tkk'], stale: { mos: 'x' } })), 'fav,soon,new,old,stale');
});

test('多關鍵字需全部符合；過期不顯示；可只看新上架', () => {
  const all = [mk('蛋撻 桶餐', { firstSeen: today }), mk('蛋撻'), mk('蛋撻桶過期', { endDate: '2026-12-21' })];
  assert.equal(ids(queryCoupons(all, { q: '桶 蛋撻', today })), '蛋撻 桶餐');
  assert.equal(ids(queryCoupons(all, { newOn: today, today })), '蛋撻 桶餐');
});

test('來源失敗滿 3 天才視為停止更新', () => {
  const s = (brand: string, ok: boolean, lastSuccess?: string) => ({ brand, ok, lastSuccess, label: '', url: '', count: 0 });
  const meta = {
    checkedAt: '',
    sources: [s('kfc', true, '2026-12-22T01:00:00Z'), s('tkk', false, '2026-12-21T01:00:00Z'), s('mos', false, '2026-12-08T01:00:00Z')],
  } as CrawlMeta;
  assert.deepEqual(Object.keys(staleBrands(meta, today)), ['mos']);
});

test('篩選條件與網址互轉，忽略不認得的值', () => {
  const f = { ...DEFAULT_FILTERS, brand: 'kfc', tag: '買一送一', budget: 200, people: 2, q: '蛋撻', sort: 'price' as const, fresh: true };
  assert.deepEqual(parseFilters(toSearch(f), ['kfc'], ['買一送一']), f);
  assert.equal(toSearch(DEFAULT_FILTERS), '');
  assert.deepEqual(parseFilters('?brand=x&budget=7&people=9&sort=toString&utm=1', ['kfc'], []), DEFAULT_FILTERS);
});

test('人數推估', () => {
  const cases: [string, string, number[]][] = [
    ['國王特選雙人餐', '', [2]],
    ['皇家華堡雙套餐', '', [2]],
    ['經典分享桶', '', [3]],
    ['個人比薩3個 $259', '', [2, 3]],
    ['3個大比薩$888起', '', [3]],
    ['咔啦雞腿堡x2 + 冰無糖綠茶(小)x2', '', [2]],
    ['咔啦脆雞x2 + 百事可樂(小)x1', '', [1]],
    ['單買比薩娃娃零錢包一入', '', []],
  ];
  for (const [t, d, want] of cases) assert.deepEqual(guessPeople(t, d), want, t);
});
