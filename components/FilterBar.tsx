import clsx from 'clsx';
import { ChevronDown, Sparkles, Star } from 'lucide-react';
import { QUICK_TAGS } from '@/lib/brands';
import { BUDGETS, type Filters } from '@/lib/filters';
import { PEOPLE_LABEL } from '@/lib/people';

const chip = (active: boolean) =>
  clsx(
    'flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors duration-150',
    active
      ? 'bg-red-600 text-white'
      : 'bg-stone-200/60 text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700',
  );

function Select({ label, value, onChange, options }: { label: string; value: number; onChange: (v: number) => void; options: [number, string][] }) {
  return (
    <label className="relative shrink-0">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} className={clsx(chip(value > 0), 'cursor-pointer appearance-none pr-8')}>
        {/* 下拉選單由系統繪製，選項要自己指定顏色，否則深色模式會看不清楚 */}
        <option value={0} className="bg-white text-stone-900">
          {label}
        </option>
        {options.map(([v, text]) => (
          <option key={v} value={v} className="bg-white text-stone-900">
            {text}
          </option>
        ))}
      </select>
      <ChevronDown className={clsx('pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2', value > 0 ? 'text-white' : 'text-stone-500')} />
    </label>
  );
}

interface Props {
  filters: Filters;
  onChange: (patch: Partial<Filters>) => void;
  /** 目前資料中實際存在的標籤；沒有資料的標籤不顯示 */
  tags: ReadonlySet<string>;
  newLabel: string;
  newCount: number;
  savedCount: number;
  savedOnly: boolean;
  onSavedOnly: (v: boolean) => void;
}

export default function FilterBar({ filters: f, onChange, tags, newLabel, newCount, savedCount, savedOnly, onSavedOnly }: Props) {
  return (
    <div role="group" aria-label="篩選條件" className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 py-0.5">
      {(savedCount > 0 || savedOnly) && (
        <button type="button" aria-pressed={savedOnly} onClick={() => onSavedOnly(!savedOnly)} className={chip(savedOnly)}>
          <Star className="h-3.5 w-3.5" />
          收藏 <span className="tabular opacity-70">{savedCount}</span>
        </button>
      )}
      {(newCount > 0 || f.fresh) && (
        <button type="button" aria-pressed={f.fresh} onClick={() => onChange({ fresh: !f.fresh })} className={chip(f.fresh)}>
          <Sparkles className="h-3.5 w-3.5" />
          {newLabel} <span className="tabular opacity-70">{newCount}</span>
        </button>
      )}
      <Select label="預算" value={f.budget} onChange={(budget) => onChange({ budget })} options={BUDGETS.map((b) => [b, `$${b} 內`])} />
      <Select label="人數" value={f.people} onChange={(people) => onChange({ people })} options={[1, 2, 3].map((n) => [n, PEOPLE_LABEL[n]])} />
      {QUICK_TAGS.filter((t) => tags.has(t) || f.tag === t).map((t) => (
        <button key={t} type="button" aria-pressed={f.tag === t} onClick={() => onChange({ tag: f.tag === t ? '' : t })} className={chip(f.tag === t)}>
          {t}
        </button>
      ))}
    </div>
  );
}
