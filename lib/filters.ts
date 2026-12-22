import type { SortKey } from '@/types/coupon';

/** 可分享的篩選條件，對應網址參數。收藏與常吃品牌是個人設定，存在瀏覽器裡，不放進網址 */
export interface Filters {
  brand: string;
  tag: string;
  budget: number;
  people: number;
  q: string;
  sort: SortKey;
  fresh: boolean;
}

export const DEFAULT_FILTERS: Filters = { brand: 'all', tag: '', budget: 0, people: 0, q: '', sort: 'recommended', fresh: false };

export const BUDGETS = [100, 200, 300, 500];
export const SORT_LABEL: Record<SortKey, string> = {
  recommended: '推薦排序',
  price: '價格低到高',
  newest: '最新上架',
  expiring_soon: '即將截止',
};

export function parseFilters(search: string, brands: readonly string[], tags: readonly string[]): Filters {
  const p = new URLSearchParams(search);
  const d = DEFAULT_FILTERS;
  // 網址可能被手動改過或來自舊版：不認得的值一律當作沒設定
  const pick = <T,>(v: T, ok: boolean, fallback: T) => (ok ? v : fallback);
  const brand = p.get('brand') ?? '';
  const tag = p.get('tag') ?? '';
  const budget = Number(p.get('budget'));
  const people = Number(p.get('people'));
  const sort = p.get('sort') ?? '';
  return {
    brand: pick(brand, brands.includes(brand), d.brand),
    tag: pick(tag, tags.includes(tag), d.tag),
    budget: pick(budget, BUDGETS.includes(budget), d.budget),
    people: pick(people, [1, 2, 3].includes(people), d.people),
    q: (p.get('q') ?? '').slice(0, 60),
    sort: pick(sort as SortKey, Object.hasOwn(SORT_LABEL, sort), d.sort),
    fresh: p.get('new') === '1',
  };
}

export function toSearch(f: Filters): string {
  const p = new URLSearchParams();
  if (f.brand !== 'all') p.set('brand', f.brand);
  if (f.tag) p.set('tag', f.tag);
  if (f.budget) p.set('budget', String(f.budget));
  if (f.people) p.set('people', String(f.people));
  if (f.q.trim()) p.set('q', f.q.trim());
  if (f.sort !== DEFAULT_FILTERS.sort) p.set('sort', f.sort);
  if (f.fresh) p.set('new', '1');
  const s = p.toString();
  return s ? `?${s}` : '';
}
