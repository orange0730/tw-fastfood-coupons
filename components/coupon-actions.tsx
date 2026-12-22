'use client';

import { useState } from 'react';
import clsx from 'clsx';
import { CalendarClock, ExternalLink, Star } from 'lucide-react';
import { BRAND_MAP } from '@/lib/brands';
import { PEOPLE_LABEL } from '@/lib/people';
import type { CouponView } from '@/types/coupon';
import { fmtTaipei } from './SourcesPanel';

// 列表（CouponRow）與大卡片（CouponCard）共用的動作與小元件

export const BTN_PRIMARY =
  'flex h-11 items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3 text-sm font-bold text-white transition-colors duration-150 hover:bg-red-700 active:bg-red-800';
export const BTN_SECONDARY =
  'flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-stone-200 px-3 text-sm font-semibold text-stone-700 transition-colors duration-150 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800';

/** 點擊當下判斷裝置（不在 render 時判斷，避免與靜態 HTML 不一致） */
function detectPlatform(): 'ios' | 'android' | 'other' {
  const ua = navigator.userAgent;
  // iPadOS 13+ 的 UA 與 Mac 相同，以觸控點數區分
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'other';
}

/** 寫入剪貼簿；非 HTTPS / 舊瀏覽器 fallback 到 execCommand */
function writeClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
  legacyCopy(text);
  return Promise.resolve();
}
function legacyCopy(text: string) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
}

export function Expiry({ c }: { c: CouponView }) {
  if (c.expired) return <span className="text-xs font-medium text-stone-400">已過期</span>;
  if (c.staleSince !== undefined)
    return (
      <span className="text-xs text-amber-700 dark:text-amber-400">{c.staleSince ? `${fmtTaipei(c.staleSince).split(' ')[0]} 的資料` : '資料未更新'}</span>
    );
  if (c.endDateEstimated) return <span className="text-xs text-stone-500 dark:text-stone-400">期限依官網公告</span>;
  const soon = c.daysLeft <= 7;
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 text-xs font-medium tabular',
        soon ? 'rounded-md bg-amber-100 px-1.5 py-0.5 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' : 'text-stone-500 dark:text-stone-400',
      )}
    >
      <CalendarClock className="h-3.5 w-3.5" />
      {c.daysLeft === 0 ? '今天截止' : soon ? `剩 ${c.daysLeft} 天` : `${c.endDate.slice(5).replace('-', '/')} 截止`}
    </span>
  );
}

export interface CouponItemProps {
  coupon: CouponView;
  isNew: boolean;
  saved: boolean;
  onSave: (id: string) => void;
  onCopied: (msg: string) => void;
}

export function useCouponActions(c: CouponView, onCopied: (msg: string) => void) {
  const [copied, setCopied] = useState(false);
  const [storePicker, setStorePicker] = useState(false);
  const brand = BRAND_MAP[c.brand];
  const orderUrl = c.orderUrl ?? brand.orderUrl;
  const app = c.expired ? undefined : brand.app;

  const copy = (msg: string): Promise<void> => {
    if (!c.code) return Promise.resolve();
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
    onCopied(msg);
    return writeClipboard(c.code);
  };

  // 一鍵開 App：先複製代碼（App 內需手動輸入），再依系統開啟商店頁（已安裝會顯示「打開」）；
  // 電腦上沒有 App 可開，改為展開兩個商店連結
  const openApp = async () => {
    if (!app) return;
    const platform = detectPlatform();
    const url = platform === 'ios' ? app.ios : platform === 'android' ? app.android : undefined;
    if (!url) {
      setStorePicker((v) => !v);
      return;
    }
    if (c.code) await copy(`已複製 ${c.code}，在 App 結帳時貼上`).catch(() => undefined);
    window.location.href = url;
  };

  // 主要動作：
  //  - 有網頁點餐 → 「前往點餐」（肯德基 / 達美樂的連結已帶入代碼；其他品牌有代碼則同時複製）
  //  - 只有 App 能用的優惠（麥當勞、APP 專屬）→ 「開啟 App」為主，官網為輔
  const needsManualCode = !!c.code && !c.codeAutoApplied;
  return {
    brand,
    app,
    copied,
    copy,
    openApp,
    storePicker,
    needsManualCode,
    appFirst: !!app && (!orderUrl || c.tags.includes('APP 專屬')),
    hasOrder: !!orderUrl,
    ctaHref: c.expired ? undefined : (orderUrl ?? c.sourceUrl),
    onCta: () => {
      if (needsManualCode) void copy(`已複製 ${c.code}，到結帳頁貼上即可`);
    },
  };
}

export function SaveButton({ title, saved, onClick, className }: { title: string; saved: boolean; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={`收藏 ${title}`}
      className={clsx(
        'grid shrink-0 place-items-center transition-colors duration-150',
        saved ? 'text-amber-500' : 'text-stone-400 hover:text-stone-700 dark:hover:text-stone-200',
        className,
      )}
    >
      <Star className={clsx('h-[18px] w-[18px]', saved && 'fill-current')} />
    </button>
  );
}

export function NewBadge() {
  return <span className="shrink-0 rounded bg-emerald-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">新</span>;
}

export function StorePicker({ c }: { c: CouponView }) {
  const app = BRAND_MAP[c.brand].app;
  if (!app) return null;
  return (
    <div className="mt-3 rounded-xl bg-stone-50 p-3 text-[13px] leading-relaxed text-stone-600 dark:bg-stone-950/40 dark:text-stone-300">
      <p>
        在手機上點「App」會直接開啟 <strong className="font-semibold text-stone-800 dark:text-stone-100">{app.name}</strong> 的商店頁，已安裝會顯示「打開」。
        {c.code && <> 優惠代碼 <span className="font-mono font-semibold">{c.code}</span> 請在 App 結帳時輸入。</>}
      </p>
      <div className="mt-2.5 flex gap-2">
        {app.ios && (
          <a href={app.ios} target="_blank" rel="noopener noreferrer" className={clsx(BTN_SECONDARY, 'flex-1')}>
            App Store
          </a>
        )}
        {app.android && (
          <a href={app.android} target="_blank" rel="noopener noreferrer" className={clsx(BTN_SECONDARY, 'flex-1')}>
            Google Play
          </a>
        )}
      </div>
    </div>
  );
}

export function CouponDetails({ c, withDescription }: { c: CouponView; withDescription?: boolean }) {
  return (
    <div
      id={`${c.id}-details`}
      className="mt-3 space-y-2 rounded-xl bg-stone-50 p-3 text-[13px] leading-relaxed text-stone-600 dark:bg-stone-950/40 dark:text-stone-300"
    >
      {withDescription && c.description && <p>{c.description}</p>}
      {c.conditions && <p>{c.conditions}</p>}
      <dl className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-1 text-xs tabular">
        {c.startDate && (
          <>
            <dt className="text-stone-400">開始</dt>
            <dd>{c.startDate}</dd>
          </>
        )}
        <dt className="text-stone-400">截止</dt>
        <dd>{c.endDateEstimated ? '官方未公布，依官網為準' : c.endDate}</dd>
        {c.people.length > 0 && (
          <>
            <dt className="text-stone-400">人數</dt>
            <dd>約 {c.people.map((n) => PEOPLE_LABEL[n]).join('、')}（依份量推估）</dd>
          </>
        )}
        {c.tags.length > 0 && (
          <>
            <dt className="text-stone-400">分類</dt>
            <dd>{c.tags.join('、')}</dd>
          </>
        )}
      </dl>
      <a
        href={c.sourceUrl}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline dark:text-red-400"
      >
        官方活動頁 <ExternalLink className="h-3 w-3" />
      </a>
    </div>
  );
}
