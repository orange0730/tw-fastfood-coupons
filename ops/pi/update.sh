#!/usr/bin/env bash
# 在家裡的 Raspberry Pi 執行爬蟲並推回 GitHub（push 會觸發網站部署）。
# 用途：麥當勞會拒絕 GitHub 機房的連線，從一般家用網路可正常讀取。
# 注意：會把這個資料夾重設成 origin/main，請使用專用的 clone，不要在裡面改程式。
set -euo pipefail
cd "$(dirname "$0")/../.."

git fetch -q origin main
git reset -q --hard origin/main

# 套件清單有變才重新安裝
lock=$(git hash-object package-lock.json)
if [[ ! -d node_modules || "$(cat node_modules/.lock-hash 2>/dev/null)" != "$lock" ]]; then
  npm ci --no-audit --no-fund
  echo "$lock" > node_modules/.lock-hash
fi

npm run crawl

git add data/coupons.json data/meta.json
if git diff --cached --quiet; then
  echo "沒有變更"
  exit 0
fi
git commit -q -m "chore(data): home crawl"
# GitHub 上的排程剛好同時推送時會被拒絕：不強推，下次執行會從最新版本重來
git push -q origin HEAD:main
