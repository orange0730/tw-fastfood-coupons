/**
 * 適合人數：官方沒有提供，依名稱與份量推估。1、2，3 代表 3 人以上。
 * 判斷不出來（例如點數卡、周邊商品）回傳空陣列，選了人數就不會列出。
 */
export const PEOPLE_LABEL: Record<number, string> = { 1: '1 人', 2: '2 人', 3: '3 人以上' };

export function guessPeople(title: string, description = ''): number[] {
  const all = `${title} ${description}`;
  if (/零錢包|玩具|雲朵包|貴賓卡|VIP卡|甜心卡|會員|優惠券（|陀螺餐/.test(title)) return [];

  // 1. 名稱直接寫明
  if (/全家|派對|分享桶|狂歡桶|炸雞桶|大套餐|超級大餐|豪華餐|拼盤|多人/.test(title)) return [3];
  if (/雙人|兩人|2\s*人|雙套餐/.test(title)) return [2];
  if (/單人|獨享|一人/.test(title)) return [1];

  // 2. 比薩依尺寸與數量：小 1–2 人、大 2 人以上；兩個以上大比薩算 3 人以上
  if (/樂無邊/.test(title)) return [2, 3]; // 達美樂的大比薩系列
  if (/比薩/.test(all)) {
    if (/個人比薩/.test(title)) return /[2-9]\s*個|[*x]\s*[2-9]/.test(title) ? [2, 3] : [1];
    if (/[2-9]\s*個大比薩|大比薩\s*[2-9]\s*個|大比薩送大比薩/.test(all)) return [3];
    if (/薄比薩\s*2\s*個/.test(title)) return [2];
    if (/小比薩/.test(title)) return [1, 2];
    return [2, 3];
  }

  // 3. 看主餐或飲料的份數
  if (/雞腿堡\s*x\s*2|飲\s*X\s*2|茶\(小\)\s*x\s*2/i.test(all)) return [2];
  if ((title.match(/堡/g) ?? []).length >= 2) return [2];
  if (/(8翅8腿)/.test(title)) return [2, 3];
  if (/4翅4腿/.test(title)) return [1, 2];
  if (/個人餐|自由配|1\s*\+\s*1|買一送一|堡|餐$|筆管麵|飯麵|千層麵|午茶|蛋撻|脆雞/.test(title)) return [1];
  return [];
}
