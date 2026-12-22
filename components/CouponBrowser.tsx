'use client';

import Link from 'next/link';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownUp, CircleAlert, ExternalLink, LayoutGrid, List, RefreshCw, SearchX, ShieldCheck, Star, Zap } from 'lucide-react';
import clsx from 'clsx';
import { BRANDS, BRAND_MAP, QUICK_TAGS } from '@/lib/brands';
import { DEFAULT_FILTERS, SORT_LABEL, parseFilters, toSearch, type Filters } from '@/lib/filters';
import { countByBrand, queryCoupons, staleBrands, todayTaipei } from '@/lib/query';
import { isStringList, useStored } from '@/lib/useStored';
import type { BrandId, Coupon, CrawlMeta, SortKey } from '@/types/coupon';
import AdBanner from './AdBanner';
import BrandBar from './BrandBar';
import CouponCard from './CouponCard';
import CouponRow from './CouponRow';
import FilterBar from './FilterBar';
import Header from './Header';
import SourcesPanel, { fmtTaipei } from './SourcesPanel';
import Toast from './Toast';

type ViewMode = 'list' | 'card';
/** 每幾則優惠插入一則原生廣告 */
const AD_EVERY: Record<ViewMode, number> = { list: 12, card: 7 };

const BRAND_IDS = BRANDS.map((b) => b.id);
const NO_IDS: string[] = [];
const isViewMode = (v: unknown): v is ViewMode => v === 'list' || v === 'card';
const toggled = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

interface Props {
  coupons: Coupon[];
  updatedAt: string | null;
  meta: CrawlMeta | null;
  /** 建置當天（台北時區）。首次渲染沿用它以吻合靜態 HTML，掛載後再換成使用者的今天 */
  buildDate: string;
}

export default function CouponBrowser({ coupons, updatedAt, meta, buildDate }: Props) {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [savedOnly, setSavedOnly] = useState(false);
  const [today, setToday] = useState(buildDate);
  const [outdated, setOutdated] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [saved, setSaved] = useStored('saved-coupons', NO_IDS, isStringList);
  const [favBrands, setFavBrands] = useStored('fav-brands', NO_IDS, isStringList);
  const [view, setView] = useStored<ViewMode>('view', 'list', isViewMode);

  // 靜態頁面可能在建置數天後才被開啟：重新以當下日期計算剩餘天數與過期狀態
  useEffect(() => setToday(todayTaipei()), []);

  // 篩選條件 ↔ 網址：開啟分享連結時套用，按上一頁 / 下一頁時還原
  useEffect(() => {
    const read = () => setFilters(parseFilters(window.location.search, BRAND_IDS, QUICK_TAGS));
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);

  const update = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    const url = window.location.pathname + toSearch(next) + window.location.hash;
    // 打字搜尋時只取代目前網址，否則每個字都會多一筆上一頁
    if ('q' in patch && Object.keys(patch).length === 1) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);
  };

  // 每日排程超過 36 小時沒跑（GitHub 排程延遲通常數小時內），提醒使用者資料可能不是最新
  const checkedAt = meta?.checkedAt ?? updatedAt;
  useEffect(() => {
    if (checkedAt) setOutdated(Date.now() - Date.parse(checkedAt) > 36 * 3600_000);
  }, [checkedAt]);

  const stale = useMemo(() => staleBrands(meta, today), [meta, today]);
  const crawlDay = checkedAt ? todayTaipei(new Date(checkedAt)) : today;
  const savedIds = useMemo(() => new Set(saved), [saved]);
  const active = useMemo(() => queryCoupons(coupons, { today }), [coupons, today]);
  const tags = useMemo(() => new Set(active.flatMap((c) => c.tags)), [active]);
  const newIds = useMemo(() => new Set(queryCoupons(coupons, { today, newOn: crawlDay }).map((c) => c.id)), [coupons, today, crawlDay]);
  // 只算仍在架上的收藏，下架的不計入
  const savedCount = active.filter((c) => savedIds.has(c.id)).length;

  // 品牌數量以「除了品牌以外的條件」計算，讓品牌列顯示切換後會看到幾筆
  const withoutBrand = useMemo(
    () =>
      queryCoupons(coupons, {
        tag: filters.tag,
        q: filters.q,
        budget: filters.budget,
        people: filters.people,
        newOn: filters.fresh ? crawlDay : undefined,
        ids: savedOnly ? savedIds : undefined,
        sort: filters.sort,
        favBrands,
        stale,
        today,
      }),
    [coupons, filters, crawlDay, savedOnly, savedIds, favBrands, stale, today],
  );
  const brandCounts = useMemo(() => countByBrand(withoutBrand), [withoutBrand]);
  const brand = filters.brand === 'all' ? null : BRAND_MAP[filters.brand as BrandId];
  const items = brand ? withoutBrand.filter((c) => c.brand === brand.id) : withoutBrand;
  const staleSource = brand && brand.id in stale ? meta?.sources.find((s) => s.brand === brand.id) : undefined;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const onSave = (id: string) => {
    showToast(savedIds.has(id) ? '已取消收藏' : '已收藏，存在這台裝置的瀏覽器');
    setSaved(toggled(saved, id));
  };

  const reset = () => {
    setSavedOnly(false);
    update({ ...DEFAULT_FILTERS, sort: filters.sort });
  };

  const filtered = savedOnly || toSearch({ ...filters, sort: DEFAULT_FILTERS.sort }) !== '';
  const Item = view === 'list' ? CouponRow : CouponCard;

  return (
    <>
      <Header query={filters.q} onQuery={(q) => update({ q })} />

      {/* 1. 頂部通欄：在 Header 下方、不覆蓋導航 */}
      <AdBanner slot="top" className="mx-auto max-w-7xl px-4 pt-4" />

      {/* pb-24：為手機吸底的 AdSense 錨定廣告預留空間，避免遮擋最後一排操作按鈕 */}
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 lg:pb-12">
        <section aria-labelledby="page-title" className="mb-5">
          <h1 id="page-title" className="text-2xl font-black tracking-tight sm:text-3xl">
            今天吃速食，先查優惠
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-500 dark:text-stone-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              全部取自品牌官網
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-amber-500" />
              一鍵複製代碼、直達點餐頁
            </span>
            <span className="inline-flex items-center gap-1.5 tabular">
              <RefreshCw className="h-3.5 w-3.5" />
              {Object.keys(countByBrand(active)).length} 個品牌 · 每日自動更新 · 最後檢查 {fmtTaipei(checkedAt)}
            </span>
          </p>
          {outdated && (
            <p role="status" className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              資料已超過一天半未更新，部分優惠可能已調整，使用前請以官網為準。
            </p>
          )}
        </section>

        <div className="space-y-3">
          <BrandBar value={filters.brand} onChange={(b) => update({ brand: b })} counts={brandCounts} favorites={favBrands} stale={stale} />
          <FilterBar
            filters={filters}
            onChange={update}
            tags={tags}
            newLabel={crawlDay === today ? '今日新增' : `${Number(crawlDay.slice(5, 7))}/${Number(crawlDay.slice(8))} 新增`}
            newCount={newIds.size}
            savedCount={savedCount}
            savedOnly={savedOnly}
            onSavedOnly={setSavedOnly}
          />
        </div>

        {brand && staleSource && (
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-sm leading-relaxed text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            <CircleAlert className="mt-1 h-4 w-4 shrink-0" />
            <span>
              {brand.name}官網暫時無法自動讀取，上次更新是 <span className="tabular">{fmtTaipei(staleSource.lastSuccess)}</span>。最新優惠請看
              <a href={staleSource.url} target="_blank" rel="noopener noreferrer nofollow" className="ml-1 inline-flex items-center gap-0.5 font-semibold underline underline-offset-2">
                {brand.name}官網
                <ExternalLink className="h-3 w-3" />
              </a>
            </span>
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-stone-200 pt-4 dark:border-stone-800">
          <p className="text-sm text-stone-600 dark:text-stone-400" aria-live="polite">
            共 <strong className="font-bold text-stone-900 tabular dark:text-stone-100">{items.length}</strong> 則優惠
            {filtered && (
              <button type="button" onClick={reset} className="ml-2 font-medium text-red-600 hover:underline dark:text-red-400">
                清除篩選
              </button>
            )}
            {brand && (
              <button
                type="button"
                aria-pressed={favBrands.includes(brand.id)}
                onClick={() => setFavBrands(toggled(favBrands, brand.id))}
                className="ml-3 inline-flex items-center gap-1 font-medium text-stone-700 hover:underline dark:text-stone-300"
              >
                <Star className={clsx('h-3.5 w-3.5', favBrands.includes(brand.id) && 'fill-amber-500 text-amber-500')} />
                {favBrands.includes(brand.id) ? '取消常吃' : '設為常吃'}
              </button>
            )}
          </p>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView(view === 'list' ? 'card' : 'list')}
              aria-label={view === 'list' ? '切換為大卡片' : '切換為精簡列表'}
              className="grid h-10 w-10 place-items-center rounded-xl border border-stone-200 bg-white text-stone-600 hover:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
            >
              {view === 'list' ? <LayoutGrid className="h-4 w-4" /> : <List className="h-4 w-4" />}
            </button>
            <label className="relative flex items-center">
              <span className="sr-only">排序方式</span>
              <ArrowDownUp className="pointer-events-none absolute left-3 h-4 w-4 text-stone-400" />
              <select
                value={filters.sort}
                onChange={(e) => update({ sort: e.target.value as SortKey })}
                className="h-10 cursor-pointer appearance-none rounded-xl border border-stone-200 bg-white pl-9 pr-4 text-sm font-medium text-stone-800 hover:border-stone-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
              >
                {(Object.keys(SORT_LABEL) as SortKey[]).map((k) => (
                  <option key={k} value={k}>
                    {SORT_LABEL[k]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-6">
          <section className="min-w-0 flex-1" aria-label="優惠列表">
            {items.length === 0 ? (
              <EmptyState
                title={staleSource ? `目前沒有${brand!.name}的優惠資料` : coupons.length ? '找不到符合的優惠' : '目前沒有優惠資料'}
                hint={staleSource ? '可以先看其他品牌，或直接到官網查看。' : coupons.length ? '換個關鍵字，或清除篩選條件看看。' : '資料每日自動更新，請稍後再回來看看。'}
                action="清除篩選"
                onAction={reset}
              />
            ) : (
              <div className={view === 'list' ? 'grid gap-2 md:grid-cols-2' : 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'}>
                {items.map((c, i) => (
                  <Fragment key={c.id}>
                    <Item coupon={c} isNew={newIds.has(c.id)} saved={savedIds.has(c.id)} onSave={onSave} onCopied={showToast} />
                    {/* 2. 資訊流原生廣告 */}
                    {(i + 1) % AD_EVERY[view] === 0 && i !== items.length - 1 && (
                      <AdBanner key={view} slot="infeed" inList={view === 'list'} className={view === 'list' ? 'md:col-span-full' : undefined} />
                    )}
                  </Fragment>
                ))}
              </div>
            )}
          </section>

          {/* 3. 桌面側邊欄：lg 以上才顯示，sticky 跟隨捲動 */}
          <AdBanner slot="sidebar" className="sticky top-24 hidden shrink-0 lg:block" />
        </div>

        <SourcesPanel meta={meta} stale={stale} />
      </main>

      <footer className="border-t border-stone-200 pb-24 pt-8 text-xs leading-relaxed text-stone-500 lg:pb-8 dark:border-stone-800 dark:text-stone-400">
        <div className="mx-auto max-w-7xl px-4">
          <p>本站為非官方優惠彙整，與各品牌無合作關係。品牌名稱與商標屬各權利人所有。</p>
          <p className="mt-1">優惠內容、價格與期限以各品牌官網及門市公告為準；資料每日自動檢查更新。</p>
          <p className="mt-3">
            <Link href="/privacy/" className="font-medium text-stone-600 underline-offset-2 hover:underline dark:text-stone-300">
              隱私權政策
            </Link>
          </p>
        </div>
      </footer>

      <Toast message={toast} />
    </>
  );
}

function EmptyState({ title, hint, action, onAction }: { title: string; hint: string; action: string; onAction: () => void }) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-20 text-center dark:border-stone-700 dark:bg-stone-900">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-stone-100 dark:bg-stone-800">
        <SearchX className="h-6 w-6 text-stone-400" />
      </span>
      <p className="mt-4 text-base font-bold">{title}</p>
      <p className="mt-1 text-sm text-stone-500">{hint}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-5 h-11 rounded-xl bg-stone-900 px-5 text-sm font-bold text-white transition-colors hover:bg-stone-700 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-200"
      >
        {action}
      </button>
    </div>
  );
}
