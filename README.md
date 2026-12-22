# 速食優惠情報站 Taiwan Fast Food Coupons

彙整台灣速食品牌官網公開優惠，一鍵複製優惠碼、直接前往官方點餐頁或開啟品牌 App。

**網站：https://wudodo.me/tw-fastfood-coupons/**

| 品牌 | 資料來源（皆為官網） | 一鍵點餐 | 官方 App |
|---|---|---|---|
| 麥當勞 | 「最新活動」各活動頁 | — （優惠券僅在 App） | 麥當勞APP |
| 肯德基 | 優惠券 API | 開啟餐點頁並自動帶入優惠碼 | PK雙饗卡 |
| 必勝客 | 「優惠推薦」清單 | 開啟該商品訂購頁 | 必勝客訂餐 |
| 達美樂 | 首頁優惠連結 | 開啟訂購頁並自動帶入優惠碼 | 達美樂 App |
| 漢堡王 | 官網訂餐「優惠券」分類 + 門市優惠券 | 開啟該商品訂購頁 | — |
| 摩斯 | 首頁活動 | 官方網路訂餐 | MOS Order（iPhone） |
| 頂呱呱 | 「活動快訊」 | 官方點餐系統 | — |

Subway 台灣官網沒有公開優惠資訊，暫不收錄。

### 一鍵開 App

各品牌點餐網站都沒有設定 Universal Links / App Links，網頁無法直接跳進 App 內的指定頁面。
因此「App」按鈕會先複製優惠代碼，再依裝置開啟該 App 的 App Store / Google Play 頁面（已安裝會顯示「打開」）；
電腦上則展開兩個商店連結。App 的商店 ID 都以 App Store 搜尋 API 與 Google Play 頁面核對過開發商。

## 運作方式

- `scripts/crawler.ts` 每日台灣時間約 03:17 與 11:47 由 GitHub Actions 執行（GitHub 排程可能延遲），結果寫入 `data/coupons.json`。
- 每次執行也會更新 `data/meta.json`（檢查時間、各來源狀態），網站顯示「最後檢查」時間與「資料來源」狀態；超過 36 小時未更新會顯示提醒。
- 接著以 Next.js 靜態輸出（`output: 'export'`）建置，部署到 GitHub Pages。篩選、搜尋、排序都在瀏覽器端進行（`lib/query.ts`）。
- 任一來源失敗時保留該品牌上次的資料，過期後移除；連續 3 天失敗，網站會標示該品牌暫時無法更新並附官網連結。官方下架的優惠會在下次爬取時移除。
- 官網明確拒絕自動讀取時（403、驗證頁）不繞過。目前摩斯官網有防機器人驗證，無法自動更新，可用下面的方式手動補充。
- 適合人數由 `lib/people.ts` 依名稱與份量推估，並非官方資訊。
- 篩選條件會寫進網址，可直接分享，例：`?brand=kfc&people=2&sort=price`。收藏與常吃品牌只存在使用者的瀏覽器。

### 手動補充優惠

編輯 `data/manual.json`（可直接在 GitHub 網頁上改），存檔後網站會自動重新部署，過了 `endDate` 就不再顯示：

```json
[
  {
    "brand": "mos",
    "title": "優惠名稱",
    "discountPrice": 99,
    "startDate": "2027-01-01",
    "endDate": "2027-01-31",
    "tags": ["套餐"],
    "sourceUrl": "https://www.mos.com.tw/"
  }
]
```

`brand`、`title`、`startDate`、`endDate`、`sourceUrl` 必填，格式有誤時建置會失敗並指出是第幾筆。

### 從 Raspberry Pi 更新（選用）

麥當勞官網會拒絕 GitHub 機房的連線，從家用網路則可正常讀取。`ops/pi/` 的 systemd timer 每天約 10:40 在 Pi 上執行同一支爬蟲並推回 `main`；GitHub 的排程照常執行，抓不到麥當勞時會沿用 Pi 的資料。需要一把有寫入權限的 deploy key，以及放在 `/home/orange/tw-fastfood-coupons` 的專用 clone：

```bash
sudo cp ops/pi/coupons-update.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now coupons-update.timer
```

## 開發

```bash
npm install
npm run crawl   # 抓取最新優惠（或 npm run seed 產生離線示範資料）
npm run dev     # http://localhost:3000
npm test        # 解析、篩選與排序的測試
```

## 聲明

本站為非官方優惠彙整，與各品牌無合作關係，品牌名稱與商標屬各權利人所有。優惠內容、價格與期限以各品牌官網及門市公告為準。
