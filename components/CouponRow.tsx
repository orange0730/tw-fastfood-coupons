'use client';

import { useState } from 'react';
import clsx from 'clsx';
import { ArrowUpRight, Check, ChevronDown, Copy, Globe, Smartphone } from 'lucide-react';
import BrandMark from './BrandMark';
import { CouponDetails, Expiry, NewBadge, SaveButton, StorePicker, useCouponActions, type CouponItemProps } from './coupon-actions';

const BTN = 'flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg text-[13px] font-bold transition-colors duration-150';
const PRIMARY = clsx(BTN, 'min-w-[68px] bg-red-600 px-2.5 text-white hover:bg-red-700 active:bg-red-800');
const SECONDARY = clsx(
  BTN,
  'border border-stone-200 px-2.5 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800',
);

/** 精簡列表：一則約 100px 高，手機一個畫面可看到好幾則；點標題展開說明 */
export default function CouponRow({ coupon: c, isNew, saved, onSave, onCopied }: CouponItemProps) {
  const [open, setOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const { brand, app, copied, copy, openApp, storePicker, appFirst, hasOrder, ctaHref, onCta } = useCouponActions(c, onCopied);
  const toggle = () => setOpen((v) => !v);

  return (
    <article className="self-start rounded-2xl border border-stone-200 bg-white p-2.5 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex gap-3">
        <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-stone-100 dark:bg-stone-800">
          {c.imageUrl && !imgFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={(el) => {
                // 圖片可能在 hydration 前就載入失敗（onError 不會觸發），掛載時補判斷
                if (el?.complete && !el.naturalWidth) setImgFailed(true);
              }}
              src={c.imageUrl}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <BrandMark brand={c.brand} size="md" />
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start gap-2">
            <h3 className="min-w-0 flex-1 text-sm font-bold leading-snug">
              <button
                type="button"
                onClick={toggle}
                aria-expanded={open}
                aria-controls={`${c.id}-details`}
                className="block w-full rounded text-left text-stone-900 dark:text-stone-50"
              >
                <span className={clsx(!open && 'line-clamp-2')}>{c.title}</span>
              </button>
            </h3>
            {c.discountPrice != null && (
              <div className="shrink-0 text-right leading-none tabular">
                <span className="text-lg font-black tracking-tight text-red-600 dark:text-red-400">
                  ${c.discountPrice.toLocaleString()}
                  {c.priceFrom && <span className="text-xs font-bold">起</span>}
                </span>
                {c.originalPrice != null && (
                  <span className="mt-1 block text-xs text-stone-500 line-through dark:text-stone-400">${c.originalPrice.toLocaleString()}</span>
                )}
              </div>
            )}
          </div>

          <div className="mt-auto flex items-end justify-between gap-1 pt-1.5">
            <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
              {isNew && <NewBadge />}
              <span className="flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-stone-600 dark:text-stone-300">
                <BrandMark brand={c.brand} size="xs" />
                {brand.name}
              </span>
              {/* 沒公布期限的佔多數，列表裡省略這行，展開後才說明 */}
              {(!c.endDateEstimated || c.staleSince !== undefined) && <Expiry c={c} />}
            </div>

            <div className="flex shrink-0 items-center">
              <SaveButton title={c.title} saved={saved} onClick={() => onSave(c.id)} className="h-9 w-9 rounded-lg" />
              {appFirst ? (
                <button type="button" onClick={openApp} className={PRIMARY}>
                  <Smartphone className="h-3.5 w-3.5" />
                  App
                </button>
              ) : (
                <a href={ctaHref} target="_blank" rel="noopener noreferrer nofollow" onClick={onCta} className={PRIMARY}>
                  {hasOrder ? '點餐' : '查看'}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {storePicker && <StorePicker c={c} />}
      {open && (
        <>
          <CouponDetails c={c} withDescription />
          <div className="mt-2 flex flex-wrap gap-2">
            {c.code && (
              <button type="button" onClick={() => copy(`已複製優惠代碼 ${c.code}`)} className={SECONDARY}>
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                代碼 <span className="font-mono">{c.code}</span>
              </button>
            )}
            {appFirst
              ? ctaHref && (
                  <a href={ctaHref} target="_blank" rel="noopener noreferrer nofollow" onClick={onCta} className={SECONDARY}>
                    <Globe className="h-3.5 w-3.5" />
                    官網
                  </a>
                )
              : app && (
                  <button type="button" onClick={openApp} aria-label={`開啟 ${app.name}`} className={SECONDARY}>
                    <Smartphone className="h-3.5 w-3.5" />
                    App
                  </button>
                )}
            <button type="button" onClick={toggle} className={clsx(SECONDARY, 'ml-auto')}>
              收合
              <ChevronDown className="h-3.5 w-3.5 rotate-180" />
            </button>
          </div>
        </>
      )}
    </article>
  );
}
