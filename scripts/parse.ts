// 爬蟲用的純文字解析（不連網），測試見 scripts/parse.test.ts

export const num = (s: string | undefined) => {
  const n = Number((s ?? '').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

/**
 * 從活動標題找售價。「現省232元」「滿350元」「50元無限加購」都不是售價，要略過。
 * 例：「9塊炸雞桶399元」→ 399；「8塊狂歡桶359元起」→ 359 起
 */
export function parsePrice(text: string): { price?: number; from?: boolean } {
  for (const m of text.matchAll(/(?:\$\s?(\d{2,4})|(\d{2,4})\s*元)(\s*起)?/g)) {
    const before = text.slice(Math.max(0, m.index - 4), m.index);
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 5);
    if (/省|折抵|折價|現折|滿|送|贈|回饋/.test(before) || /加購|折價|抵用|購物金|優惠券/.test(after)) continue;
    return { price: Number(m[1] ?? m[2]), from: !!m[3] || undefined };
  }
  return {};
}

/** 活動內文的正式期間：「活動時間：2026.12.21(一)－2026.12.25(五)」；只寫開始日時 end 為 undefined */
export function parseEventPeriod(text: string): { start?: string; end?: string } {
  const date = String.raw`(\d{4})[./](\d{1,2})[./](\d{1,2})(?:\s*[(（][^)）]*[)）])?`;
  const m = text.match(new RegExp(String.raw`活動(?:時間|日期|期間)\s*[：:]\s*${date}(?:\s*[-~～－–—至]\s*${date})?`));
  if (!m) return {};
  const iso = (y: string, mo: string, d: string) => `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
  return { start: iso(m[1], m[2], m[3]), end: m[4] ? iso(m[4], m[5], m[6]) : undefined };
}

/** 公司公告、政策、徵才等不是優惠的頁面（官網常把它們和活動放在同一區） */
const NOT_PROMO = /聲明|招標|防治|申訴|懲戒|處理要點|處理規範|個資|隱私權|徵才|招募|股東|財報|公告事項|停止營業|多元支付/;
export const isNotPromo = (title: string) => NOT_PROMO.test(title);

/** 同一商品出現在多個分類時只留一筆，標籤合併 */
export function dedupeByKey<T extends { key: string; tags: string[] }>(list: T[]): T[] {
  const out = new Map<string, T>();
  for (const d of list) {
    const prev = out.get(d.key);
    if (prev) prev.tags = [...new Set([...prev.tags, ...d.tags])];
    else out.set(d.key, { ...d });
  }
  return [...out.values()];
}
