'use client';

import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { ADSENSE_CLIENT, AD_SLOTS, INFEED_LAYOUT_KEY, adsEnabled } from '@/lib/ads';

export type AdSlot = 'top' | 'infeed' | 'sidebar';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** 送出請求後多久還沒有廣告就收起版位（沒有廣告可填、被攔截、腳本載入失敗） */
const EMPTY_AFTER_MS = 5_000;
const PUSH_DELAY_MS = 300;

/**
 * 廣告版位封裝：外層容器先預留固定尺寸（避免廣告載入時版面跳動），內層是 AdSense <ins>。
 * 沒有設定 AdSense 時不渲染；有設定但沒有廣告時整個版位收起，不留空框。
 */
const SLOT_STYLE: Record<AdSlot, string> = {
  // 手機 320x50 / 平板 728x90 / 桌機 970x90 — 以固定高度預留，寬度自適應
  top: 'h-[50px] md:h-[90px] w-full rounded-xl',
  // 大卡片模式：與優惠卡同尺寸（Grid 會撐滿同列高度）
  infeed: 'min-h-[360px] h-full rounded-2xl',
  // 300x600（lg 以上才顯示）
  sidebar: 'h-[600px] w-[300px] rounded-2xl',
};

function AdUnit({ slot, adSlotId, onEmpty }: { slot: AdSlot; adSlotId: string; onEmpty: (empty: boolean) => void }) {
  const ref = useRef<HTMLModElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;

    // AdSense 會在 <ins> 寫入 data-ad-status="filled" / "unfilled"；較晚才填入時會再展開
    const status = new MutationObserver(() => {
      if (!el.dataset.adStatus) return;
      clearTimeout(timer);
      onEmpty(el.dataset.adStatus !== 'filled');
    });
    status.observe(el, { attributes: true, attributeFilter: ['data-ad-status'] });

    // 版位有實際寬度才請求廣告：手機上隱藏的側邊欄（寬度 0）不送請求，
    // 背景分頁載入時寬度為 0 也會等到可見再送，避免 AdSense「availableWidth=0」錯誤
    const tryPush = () => {
      if (el.offsetWidth === 0) return false;
      // 同一個 <ins> 只能 push 一次（React Strict Mode 會執行兩次 effect）
      if (!el.dataset.adsbygoogleStatus) {
        try {
          (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch {
          // 廣告攔截器或腳本尚未載入：逾時後收起
        }
      }
      if (!el.dataset.adStatus) timer = setTimeout(() => onEmpty(true), EMPTY_AFTER_MS);
      return true;
    };

    const ro = new ResizeObserver(() => tryPush() && ro.disconnect());
    // 稍等再送：從分享連結進來時，套用篩選會立刻重排列表並移除部分版位，
    // 已送出卻找不到版位的請求會讓 AdSense 報錯（no_div）
    const start = setTimeout(() => {
      if (!tryPush()) ro.observe(el);
    }, PUSH_DELAY_MS);
    return () => {
      clearTimeout(start);
      clearTimeout(timer);
      ro.disconnect();
      status.disconnect();
    };
  }, [onEmpty]);

  const fluid = slot === 'infeed' && INFEED_LAYOUT_KEY;
  return (
    <ins
      ref={ref}
      className={clsx('adsbygoogle', `adslot-${slot}`)}
      data-ad-client={ADSENSE_CLIENT}
      data-ad-slot={adSlotId}
      // 資訊流：有 layout key 用原生 fluid 格式；其餘依容器尺寸出固定大小廣告（不自動長高，避免 CLS）
      {...(fluid ? { 'data-ad-format': 'fluid', 'data-ad-layout-key': INFEED_LAYOUT_KEY } : {})}
    />
  );
}

export default function AdBanner({ slot, inList, className }: { slot: AdSlot; /** 放在精簡列表中：高度隨廣告內容 */ inList?: boolean; className?: string }) {
  const [empty, setEmpty] = useState(false);
  const adSlotId = AD_SLOTS[slot];
  if (!adsEnabled || !adSlotId) return null;

  return (
    <div className={clsx(className, empty && '!hidden')}>
      <aside
        aria-label="贊助商廣告"
        data-ad-slot={slot}
        className={clsx(
          'relative overflow-hidden border border-stone-200 bg-stone-100 text-stone-400 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-500',
          inList ? 'min-h-[104px] rounded-2xl' : SLOT_STYLE[slot],
        )}
      >
        <span className="absolute left-2 top-1.5 z-10 text-[10px] font-medium tracking-wide">廣告</span>
        <div className={inList ? undefined : 'absolute inset-0'}>
          <AdUnit slot={slot} adSlotId={adSlotId} onEmpty={setEmpty} />
        </div>
      </aside>
    </div>
  );
}
