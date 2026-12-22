import { useEffect, useRef } from 'react';
import clsx from 'clsx';
import { LayoutGrid, Star } from 'lucide-react';
import { BRANDS } from '@/lib/brands';
import BrandMark from './BrandMark';

const chip = (active: boolean) =>
  clsx(
    'flex h-11 shrink-0 items-center gap-2 rounded-xl border pl-1.5 pr-3.5 text-sm font-medium transition-colors duration-150',
    active
      ? 'border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900'
      : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-500',
  );

const Count = ({ n, active }: { n: number; active: boolean }) => (
  <span className={clsx('tabular text-xs', active ? 'opacity-70' : 'text-stone-400 dark:text-stone-500')}>{n}</span>
);

export default function BrandBar({
  value,
  onChange,
  counts,
  favorites,
  stale,
}: {
  value: string;
  onChange: (v: string) => void;
  counts: Record<string, number>;
  /** 常吃品牌，排在最前面 */
  favorites: readonly string[];
  /** 官網暫時無法讀取的品牌：即使沒有優惠也保留按鈕，點了會說明原因 */
  stale: Record<string, string>;
}) {
  const nav = useRef<HTMLElement>(null);
  // 從分享連結進來時，選取的品牌可能在畫面外：只水平捲動品牌列，不動頁面
  useEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && nav.current) nav.current.scrollTo({ left: el.offsetLeft - (nav.current.clientWidth - el.offsetWidth) / 2 });
  }, [value]);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  // 沒有符合優惠的品牌不顯示，避免點了得到空結果（目前選取的例外，否則按鈕會憑空消失）
  const isFav = (id: string) => favorites.includes(id);
  const brands = BRANDS.filter((b) => b.id !== 'other' && (counts[b.id] || b.id in stale || b.id === value)).sort(
    (a, b) => Number(isFav(b.id)) - Number(isFav(a.id)),
  );

  return (
    <nav ref={nav} aria-label="依品牌篩選" className="no-scrollbar relative -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5">
      <button type="button" className={chip(value === 'all')} aria-pressed={value === 'all'} onClick={() => onChange('all')}>
        <span className="grid h-7 w-7 place-items-center rounded-md bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300">
          <LayoutGrid className="h-3.5 w-3.5" />
        </span>
        全部
        <Count n={total} active={value === 'all'} />
      </button>
      {brands.map((b) => {
        const active = value === b.id;
        return (
          <button
            key={b.id}
            type="button"
            className={chip(active)}
            aria-pressed={active}
            onClick={() => onChange(active ? 'all' : b.id)}
          >
            <BrandMark brand={b.id} />
            {b.name}
            {isFav(b.id) && <Star aria-label="常吃" className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />}
            <Count n={counts[b.id] ?? 0} active={active} />
          </button>
        );
      })}
    </nav>
  );
}
