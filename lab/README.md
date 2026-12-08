# 計算器（lab）

BD 模擬器、萬能計算器、強度排行榜三個功能的獨立子頁面。

## 來源

移植自 [ROHANS 萬能瀏覽器](https://8.213.147.25/)（純前端 SPA，無需登入）。
自簽憑證，取得資料時需忽略證書校驗、直連不走代理。

資料快照時間：2026-12-08（`catalog.json` 為源站 `src/data/catalog.json`）。

## 目錄結構

```
lab/
├── index.html                    外殼：頁籤、載入態、失敗兜底、ctx 適配層
├── modules/
│   ├── artwork.js                圖集載入（來源：src/artwork.js）
│   ├── ui.js                     DOM 工具（來源：src/ui.js）
│   ├── data/
│   │   ├── catalog.json          ★ 主資料檔 2.7 MB（3202 卡 / 2968 天賦 / 794 裝備）
│   │   ├── artwork-atlas.js
│   │   ├── combat-reference.js
│   │   ├── hans-art-links.json
│   │   ├── loot-reference.js
│   │   └── wiki-combat-details.json
│   └── features/
│       ├── bd.js + bd-rules/bd-score/bd-score-data/bd-source-data/bd-export + bd.css
│       ├── calculator.js + calculator-engine.js + calculator.css
│       ├── strength.js + strength-engine/strength-profile/strength-skill-data
│       │                + strength-worker.js + strength.css
│       ├── reading-data.js       被 calculator / bd 依賴（僅讀本機狀態，不連外）
│       └── reading-extension.js  同上（擴展橋接，計算器內退化為空實現）
└── assets/game-icons/atlas.webp  圖集
```

## 三個功能

| 頁籤 | 路由 | 說明 |
|---|---|---|
| BD 模擬器 | `#bd` | 素質 / 天賦 / 裝備 / 卡片即時計算，含匯出 PNG |
| 萬能計算器 | `#calculator` | 單場試算、收益排行、掉落期望；19 項產出指標 |
| 強度排行榜 | `#strength` | 16 個三轉職業的理論強度排名 |

## 關閉 / 移除

**方式一：整目錄刪除**

```powershell
cd RORank\app
Remove-Item lab -Recurse -Force
```

再移除主站導航那一行（`tpl.html`）：

```html
<a class="stab stab-link" href="lab/index.html" ...>計算器</a>
```

以及对应的 CSS（`.stab-link` 相关三行）。之后重新构建发布即可。

**方式二：只隱藏入口（保留檔案）**

刪掉 `tpl.html` 裡的 `<a class="stab stab-link">…</a>` 一行即可。
`lab/` 目錄仍會發佈，但主站不再有入口。

## 失敗兜底

- `catalog.json` 或任一引擎模組載入失敗 → lab 頁面顯示「資料未就緒」+ 重試按鈕
- 所有模組用動態 `import()`，首次點擊頁籤才載入
- **完全不影響主站**：`lab/` 與 `index.html` / `wiki.html` 無共用程式碼

## 已知限制

| 項目 | 說明 |
|---|---|
| 對局與收益（源站 `#reading`） | 未移植。依賴瀏覽器擴展讀取 HANS 登入態，靜態 PWA 無法取得 |
| 「讀取目前角色」 | 同上，需要擴展橋接 → 計算器內退化為空 |
| 冒險清單 / 書籤 / 工作台 | 未移植（與主站功能重疊或價值低） |
| 遊戲百科 | 未重複搬遷，主站 `wiki.html` 已具備等價能力 |

## 驗證

```powershell
cd RORank\app
# 本地起服务
python -m http.server 9200
# 浏览器打开
# http://127.0.0.1:9200/lab/index.html
```

三個頁籤均應正常掛載，無 4xx 資源請求。
