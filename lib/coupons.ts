import { promises as fs } from 'fs';
import path from 'path';
import type { BrandId, Coupon } from '@/types/coupon';
import { BRAND_MAP } from './brands';

export * from './query';

const DATA_FILE = path.join(process.cwd(), 'data', 'coupons.json');

const MANUAL_FILE = path.join(process.cwd(), 'data', 'manual.json');

/** 手動補充的優惠（官網無法自動讀取的品牌用），格式見 README */
interface ManualCoupon extends Partial<Coupon> {
  brand: BrandId;
  title: string;
  startDate: string;
  endDate: string;
  sourceUrl: string;
}

async function readManual(): Promise<Coupon[]> {
  const list = JSON.parse(await fs.readFile(MANUAL_FILE, 'utf-8')) as ManualCoupon[];
  return list.map((m, i) => {
    // 手動輸入容易打錯：有問題就讓建置失敗並指出是哪一筆，不要默默上線錯的資料
    const isDate = (s: unknown) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
    const ok = m.brand in BRAND_MAP && !!m.title && isDate(m.startDate) && isDate(m.endDate) && /^https:\/\//.test(m.sourceUrl);
    if (!ok) throw new Error(`data/manual.json 第 ${i + 1} 筆格式有誤：需要 brand、title、startDate、endDate（YYYY-MM-DD）、sourceUrl（https）`);
    return { ...m, tags: m.tags ?? [], id: `${m.brand}-manual-${m.startDate}-${i}`, updatedAt: `${m.startDate}T00:00:00.000Z` };
  });
}

export async function readCoupons(): Promise<Coupon[]> {
  const crawled = await fs.readFile(DATA_FILE, 'utf-8').then((s) => JSON.parse(s) as Coupon[]).catch(() => []);
  return [...crawled, ...(await readManual())];
}
