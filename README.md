# 永恆領域：黎明之境

Three.js 2.5D MMORPG 原型，使用 GitHub Pages 提供靜態遊戲前端。

## 遊玩方式

- PC：WASD／方向鍵移動；滑鼠點地移動與鎖定怪物；空白鍵攻擊。
- 手機：建議橫向遊玩；左側虛擬搖桿移動，底部快捷列攻擊、技能與藥水。
- 首次進入會顯示方向提示；iOS Safari 不支援網頁強制鎖定方向時，請手動旋轉。

## 目前已接入的遊戲系統

- 四職業角色建立、序章、森林場景、怪物巡邏／追擊／攻擊／死亡／重生。
- 普通攻擊、職業技能、自動狩獵、自動喝水、升級與能力點分配。
- 背包堆疊、裝備／卸下／強化、怪物掉落、營地倉庫與金幣保管箱。
- NPC 對話、主線試煉、支線與每日任務、任務追蹤。
- 商店購買／出售、素材製作。
- HUD、小地圖、角色／技能／任務／地圖分頁、操作設定與 Web Audio 音效。
- 晨曦遺跡副本、森林巨獸 Boss、定時世界首領單機活動。
- PvP 戰鬥規則與訊息協定核心；尚未提供可連線對戰服務。

## 存檔與帳號狀態

目前可遊玩版本使用瀏覽器 localStorage 保存角色資料；一般重新整理不會重置存檔，但清除網站資料或更換瀏覽器／裝置會失去該份本機存檔。

server/ 已建立獨立 Node.js／SQLite 帳號與角色 metadata API，並有 Docker 部署設定及 CI 測試；服務尚未部署到公開 HTTPS 主機，也尚未接入遊戲登入 UI 或雲端遊戲進度。因此帳號與角色資料目前不能跨裝置同步。

## 部署與開發

- 遊戲：https://harchun.github.io/eternal-realm/
- GitHub：https://github.com/harchun/eternal-realm
- 帳號服務部署說明：server/README.md
- 開發清單與驗收狀態：DEVELOPMENT.md

Three.js 由 jsDelivr CDN 載入，遊玩時需要網路連線。GitHub Actions 成功代表語法／邏輯檢查與 Pages 部署流程通過，不等同 iPhone 實機操作驗收。

## 美術資產生產規範（HD-2D + 2.5D）

- 強制工作流程：`docs/art-pipeline/SKILL.md`
- 本機 MCP 安裝與工具說明：`docs/art-pipeline/MCP.md`
- Blockbench：https://web.blockbench.net/
- 素材登記表：`assets/art-pipeline/manifest.json`
- MCP server：`tools/art-pipeline-mcp/server.py`

所有遊戲美術素材須先由圖像生成產出視覺參考／貼圖，再用 Blockbench 建立可編輯的 `.bbmodel` 並匯出 GLB/glTF，經 MCP 驗證後登記、接入 Three.js、測試並提交 GitHub。不得把單張圖片當作可玩地圖；主城必須保持無敵對怪物的安全區。
