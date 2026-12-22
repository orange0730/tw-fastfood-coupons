'use client';

import { useState } from 'react';
import clsx from 'clsx';
import { ArrowUpRight, Check, ChevronDown, Copy, Globe, Smartphone, Sparkles } from 'lucide-react';
import { BRAND_MAP } from '@/lib/brands';
import type { CouponView } from '@/types/coupon';
import BrandMark from './BrandMark';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CouponDetails,
  Expiry,
  NewBadge,
  SaveButton,
  StorePicker,
  useCouponActions,
  type CouponItemProps,
} from './coupon-actions';

function Cover({ c }: { c: CouponView }) {
  const [failed, setFailed] = useState(false);
  // 官方圖片比例不一（肯德基券面 5:7 直式、漢堡王整張券頁）：
  // 接近 4:3 的照片滿版裁切；直式/方形券面完整顯示，背景鋪同圖模糊放大
  const [fit, setFit] = useState<'cover' | 'contain'>('cover');
  const brand = BRAND_MAP[c.brand];
  // 官方圖床皆允許外站引用（2026-10 驗證）；不送 Referer 以降低被擋機率
  const src = c.imageUrl ?? '';
  const measure = (img: HTMLImageElement) => {
    const { naturalWidth: w, naturalHeight: h } = img;
    if (!w) setFailed(true);
    else if (w / h < 1.15) setFit('contain');
  };

  return (
    // 固定比例容器，圖片載入前後高度不變，避免 CLS
    <div className="relative aspect-[4/3] overflow-hidden bg-stone-100 dark:bg-stone-800">
      {c.imageUrl && !failed ? (
        <>
          {fit === 'contain' && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" aria-hidden referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl" />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            // 靜態 HTML 的圖片可能在 hydration 前就載入完成（onLoad 不會觸發），掛載時補判斷一次
            ref={(el) => {
              if (el?.complete) measure(el);
            }}
            src={src}
            alt={c.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            onLoad={(e) => measure(e.currentTarget)}
            className={clsx(
              'relative h-full w-full transition-transform duration-300',
              fit === 'cover' ? 'object-cover group-hover:scale-[1.03]' : 'object-contain drop-shadow-md',
            )}
          />
        </>
      ) : (
        <div className="grid h-full place-items-center" style={{ backgroundColor: `${brand.color}14` }}>
          <BrandMark brand={c.brand} size="lg" />
        </div>
      )}
      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
        {c.discountPercent != null && c.discountPercent >= 5 && (
          <span className="rounded-lg bg-red-600 px-2 py-1 text-xs font-bold text-white shadow-sm tabular">
            省 {c.discountPercent}%
          </span>
        )}
        {c.tags.includes('APP 專屬') && (
          <span className="rounded-lg bg-white/95 px-2 py-1 text-xs font-semibold text-stone-800 shadow-sm">APP 專屬</span>
        )}
        {c.demo && <span className="rounded-lg bg-stone-900/80 px-2 py-1 text-xs font-medium text-white">示範資料</span>}
      </div>
    </div>
  );
}

export default function CouponCard({ coupon: c, isNew, saved, onSave, onCopied }: CouponItemProps) {
  const [open, setOpen] = useState(false);
  const { brand, app, copied, copy, openApp, storePicker, needsManualCode, appFirst, hasOrder, ctaHref, onCta } = useCouponActions(c, onCopied);
  const ctaLabel = c.expired ? '已過期' : hasOrder ? (needsManualCode ? '複製代碼並點餐' : '前往點餐') : '查看活動';

  return (
    <article
      className={clsx(
        'group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition-shadow duration-200 hover:shadow-lg hover:shadow-stone-900/5 dark:border-stone-800 dark:bg-stone-900 dark:hover:shadow-black/30',
        c.expired && 'opacity-60 grayscale',
      )}
    >
      <Cover c={c} />

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-stone-300">
            <BrandMark brand={c.brand} size="xs" />
            {brand.name}
          </span>
          <span className="flex items-center gap-1">
            {isNew && <NewBadge />}
            <Expiry c={c} />
            <SaveButton title={c.title} saved={saved} onClick={() => onSave(c.id)} className="-my-2 -mr-2 h-9 w-9" />
          </span>
        </div>

        <h3 className="mt-2.5 line-clamp-2 text-[15px] font-bold leading-snug text-stone-900 dark:text-stone-50">{c.title}</h3>
        {c.description && (
          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-stone-500 dark:text-stone-400">{c.description}</p>
        )}

        {c.discountPrice != null && (
          <div className="mt-3 flex items-baseline gap-2 tabular">
            <span className="text-2xl font-black tracking-tight text-red-600 dark:text-red-400">
              <span className="mr-0.5 text-base font-bold">$</span>
              {c.discountPrice.toLocaleString()}
              {c.priceFrom && <span className="ml-0.5 text-sm font-bold">起</span>}
            </span>
            {c.originalPrice != null && (
              <span className="text-sm text-stone-400 line-through">${c.originalPrice.toLocaleString()}</span>
            )}
          </div>
        )}

        <div className="mt-auto pt-4">
          {c.code && (
            // 票券造型：左右半圓缺口 + 虛線分隔
            <div className="relative mb-3 flex items-center justify-between rounded-xl border border-dashed border-stone-300 bg-stone-50 py-2 pl-3.5 pr-1.5 dark:border-stone-700 dark:bg-stone-950/40">
              <span className="absolute -left-[7px] top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border border-dashed border-stone-300 bg-white dark:border-stone-700 dark:bg-stone-900" />
              <span className="absolute -right-[7px] top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border border-dashed border-stone-300 bg-white dark:border-stone-700 dark:bg-stone-900" />
              <span className="min-w-0">
                <span className="block text-[11px] font-medium text-stone-500 dark:text-stone-400">
                  {c.codeAutoApplied ? '優惠代碼 · 點餐時自動帶入' : '優惠代碼'}
                </span>
                <span className="block truncate font-mono text-lg font-bold tracking-wider text-stone-900 dark:text-stone-50">
                  {c.code}
                </span>
              </span>
              <button
                type="button"
                onClick={() => copy(`已複製優惠代碼 ${c.code}`)}
                disabled={c.expired}
                aria-label={`複製優惠代碼 ${c.code}`}
                className={clsx(
                  'flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors duration-150 disabled:cursor-not-allowed',
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100 dark:bg-stone-800 dark:text-stone-200 dark:ring-stone-700 dark:hover:bg-stone-700',
                )}
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? '已複製' : '複製'}
              </button>
            </div>
          )}

          <div className="flex gap-2">
            {appFirst ? (
              <>
                <button type="button" onClick={openApp} className={clsx(BTN_PRIMARY, 'flex-1')}>
                  <Smartphone className="h-4 w-4" />
                  開啟 App
                </button>
                {ctaHref && (
                  <a
                    href={ctaHref}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    onClick={onCta}
                    className={BTN_SECONDARY}
                  >
                    <Globe className="h-4 w-4" />
                    官網
                  </a>
                )}
              </>
            ) : (
              <>
                <a
                  href={ctaHref}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  aria-disabled={!ctaHref}
                  onClick={onCta}
                  className={clsx(
                    'flex-1',
                    ctaHref ? BTN_PRIMARY : 'pointer-events-none flex h-11 items-center justify-center rounded-xl bg-stone-200 text-sm font-bold text-stone-500 dark:bg-stone-800',
                  )}
                >
                  {c.codeAutoApplied && ctaHref && <Sparkles className="h-4 w-4" />}
                  {ctaLabel}
                  {ctaHref && <ArrowUpRight className="h-4 w-4" />}
                </a>
                {app && (
                  <button type="button" onClick={openApp} aria-label={`開啟 ${app.name}`} className={BTN_SECONDARY}>
                    <Smartphone className="h-4 w-4" />
                    App
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls={`${c.id}-details`}
              aria-label="使用說明"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-stone-200 text-stone-500 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
            >
              <ChevronDown className={clsx('h-4 w-4 transition-transform duration-200', open && 'rotate-180')} />
            </button>
          </div>

          {storePicker && <StorePicker c={c} />}
          {open && <CouponDetails c={c} />}
        </div>
      </div>
    </article>
  );
}
