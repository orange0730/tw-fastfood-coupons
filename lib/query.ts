// 純函式：伺服器（API / 建置時）與瀏覽器端篩選共用，不可引用 fs
import type { Coupon, CouponView, CrawlMeta, SortKey } from '@/types/coupon';
import { guessPeople } from './people';

/** 以台北時區的「今天」計算，避免 UTC 伺服器日期差一天 */
export function todayTaipei(at: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(at);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

/** 來源連續失敗超過幾天才提醒；偶爾一兩天連不上不打擾使用者 */
const STALE_DAYS = 3;

/** 已多日無法更新的品牌 → 最後成功時間 */
export function staleBrands(meta: CrawlMeta | null, today = todayTaipei()): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of meta?.sources ?? []) {
    if (s.ok) continue;
    if (!s.lastSuccess || daysBetween(todayTaipei(new Date(s.lastSuccess)), today) >= STALE_DAYS) out[s.brand] = s.lastSuccess ?? '';
  }
  return out;
}

export interface CouponQuery {
  brand?: string;
  tag?: string;
  q?: string;
  /** 價格上限；沒有標價的優惠不列入 */
  budget?: number;
  /** 1、2、3（3 人以上） */
  people?: number;
  /** 只看這一天新出現的優惠 */
  newOn?: string;
  /** 只看這些 id（收藏） */
  ids?: ReadonlySet<string>;
  sort?: SortKey;
  includeExpired?: boolean;
  /** 推薦排序時排前面 */
  favBrands?: readonly string[];
  stale?: Record<string, string>;
  /** 以哪一天計算剩餘天數；預設為台北時區今天 */
  today?: string;
}

export function toView(c: Coupon, today = todayTaipei(), stale: Record<string, string> = {}): CouponView {
  const daysLeft = daysBetween(today, c.endDate);
  const discountPercent =
    c.originalPrice && c.discountPrice && c.discountPrice < c.originalPrice
      ? Math.round((1 - c.discountPrice / c.originalPrice) * 100)
      : null;
  return {
    ...c,
    daysLeft,
    expired: daysLeft < 0,
    discountPercent,
    people: guessPeople(c.title, c.description),
    staleSince: c.brand in stale ? stale[c.brand] : undefined,
  };
}

const firstSeen = (c: Coupon) => c.firstSeen ?? c.startDate ?? '';
/** 官方公布的截止日在 7 天內 */
const endingSoon = (c: CouponView) => !c.endDateEstimated && c.daysLeft <= 7;

export function queryCoupons(all: Coupon[], opts: CouponQuery): CouponView[] {
  const today = opts.today ?? todayTaipei();
  // 多個關鍵字以空白分隔，全部符合才列出
  const words = (opts.q ?? '').toLowerCase().split(/\s+/).filter(Boolean);

  let list = all.map((c) => toView(c, today, opts.stale));

  if (!opts.includeExpired) list = list.filter((c) => !c.expired);
  if (opts.brand && opts.brand !== 'all') list = list.filter((c) => c.brand === opts.brand);
  if (opts.tag) list = list.filter((c) => c.tags.includes(opts.tag!));
  if (opts.budget) list = list.filter((c) => c.discountPrice != null && c.discountPrice <= opts.budget!);
  if (opts.people) list = list.filter((c) => c.people.includes(opts.people!));
  if (opts.newOn) list = list.filter((c) => firstSeen(c) === opts.newOn);
  if (opts.ids) list = list.filter((c) => opts.ids!.has(c.id));
  if (words.length) {
    list = list.filter((c) => {
      const text = [c.title, c.description, c.code, c.conditions, ...c.tags].join(' ').toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }

  const byNewest = (a: CouponView, b: CouponView) => firstSeen(b).localeCompare(firstSeen(a));
  const byPrice = (a: CouponView, b: CouponView) => (a.discountPrice ?? Infinity) - (b.discountPrice ?? Infinity) || 0;
  // 推估的截止日不是真的，一律排在官方有公布的之後
  const byEnd = (a: CouponView, b: CouponView) =>
    Number(!!a.endDateEstimated) - Number(!!b.endDateEstimated) || a.endDate.localeCompare(b.endDate);
  const fav = (c: CouponView) => Number(opts.favBrands?.includes(c.brand) ?? false);

  list.sort((a, b) => {
    if (a.expired !== b.expired) return Number(a.expired) - Number(b.expired);
    switch (opts.sort) {
      case 'price':
        return byPrice(a, b) || byNewest(a, b);
      case 'newest':
        return byNewest(a, b);
      case 'expiring_soon':
        return byEnd(a, b) || byNewest(a, b);
      default:
        // 推薦：常吃品牌 → 來源正常的 → 快截止的 → 新上架的 → 便宜的
        return (
          fav(b) - fav(a) ||
          Number(a.staleSince !== undefined) - Number(b.staleSince !== undefined) ||
          Number(endingSoon(b)) - Number(endingSoon(a)) ||
          byNewest(a, b) ||
          byPrice(a, b)
        );
    }
  });
  return list;
}

export function countByBrand(list: CouponView[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const c of list) counts[c.brand] = (counts[c.brand] ?? 0) + 1;
  return counts;
}

export function latestUpdate(all: Coupon[]): string | null {
  return all.reduce<string | null>((m, c) => (!m || c.updatedAt > m ? c.updatedAt : m), null);
}
