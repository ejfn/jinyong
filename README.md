# 金庸群俠傳 · 網頁重製版

致敬 1996 年河洛工作室經典武俠 RPG **《金庸群俠傳》** 的等距視角網頁重製版，以 **TypeScript + Vite + HTML5 Canvas + Web Audio** 構建，**零第三方執行期相依**。

線上遊玩：<https://ejfn.github.io/jinyong/>

## 免責聲明 / Disclaimer

本專案為非官方同人致敬與網頁重製實驗，**僅作學習、技術交流與玩法研究，不含商業營利或廣告變現**。小說角色、武學設定與相關著作權／商標歸原作者及各自權利方所有；程式碼與重繪素材按專案標示維護，不含原版閉源資源。

This unofficial fan tribute is for **educational and non-commercial research only**. Literary IP, character names, and trademarks belong to their rights holders. The project does not bundle original closed-source assets.

## 遊戲特色

- **開放江湖與水墨古卷輿圖**：`120×120` 大地圖涵蓋中原、雪原、大漠、太湖與東海諸島，34 處可探索場景與 34 座差異化地標，支援揚帆出海、A* 自動尋路與驛馬速達。
- **十四天書與正邪多線終局**：集齊十四部天書登頂華山聖堂，依道德值分歧正道／中立／邪派三線「華山論劍」地獄級宗師終局戰。
- **經典養成與隊友系統**：開局隨機擲骰（`資質 < 45` 可學左右互搏）、15 位經典俠客招募（含王語嫣 `+15%` 攻防光環）、43 門武學（36 部可修煉秘籍，全數可入隊夥伴自帶武功皆可修至滿級，含十級質變的野球拳）。
- **等距回合戰棋**：`16×16` 戰場、輕功行動序、多形態招式範圍預覽、兵器武學契合、軟猬甲反傷、雙劍合璧、中毒解毒、暗器投擲與自動託管。
- **多語言與本地存檔**：預設**繁體中文**，可隨時無縫切換 **English**（舊版或不支援的語言設定會自動回退為預設繁體中文）；內建五聲音階 Web Audio 音效、3 個存檔位、自動存檔與 JSON 匯出／匯入。

## 操作說明

- **移動／互動**：點擊地面尋路或 `WASD` / 方向鍵行走；點擊 NPC／寶箱或按 `Space` / `Enter` 互動；點空白處或 `Esc` 關閉對話。
- **快捷鍵**：`C`/`Esc` 選單 · `I` 背包 · `J` 天書 · `M` 古卷大輿圖 · `L` 存取 · `B` 音效。

## 本地開發

需要 Node.js 24+：

```bash
npm install
npm run dev
```

| 指令 | 說明 |
| --- | --- |
| `npm run dev` | 啟動開發伺服器（`http://127.0.0.1:4173`） |
| `npm run typecheck` | TypeScript 嚴格型別檢查 |
| `npm test` | 執行單元測試、地圖完整性與多語言校驗 |
| `npm run build` | 型別檢查並建置 GitHub Pages 產物（`dist/`） |
| `npm run preview` | 預覽建置後的 `dist/` |
