# 永恆領域：黎明之境

**正式開發引擎：Godot 4.8 stable。**

Repository root 的 `project.godot` 是 Godot 專案入口；主要場景位於 `godot/scenes/main.tscn`，遊戲邏輯使用 GDScript。Three.js 網頁版暫時保留作為舊版參考與過渡期間的既有可玩版本，不再作為新功能的主要開發目標。

## Godot 4 開發

- 引擎設定：`project.godot`
- 主場景：`godot/scenes/main.tscn`
- 玩家場景：`godot/scenes/player.tscn`
- 玩家控制器：`godot/scripts/player_controller.gd`
- 移植進度：`DEVELOPMENT.md`

先執行 `python3 tools/godot/fetch_character_assets.py` 與 `python3 tools/godot/fetch_environment_assets.py` 取得官方 CC0 GLB，再以 Godot 4.8 stable 開啟 repository 根目錄。已部署 Godot 4.8 Web 可玩測試版：弓箭手 CC0 角色與動畫、KayKit CC0 主城、灰狼／獸人／森林巨獸、巡邏追擊 AI、遠程普攻、強力箭、多重箭、MP／冷卻、擊殺試煉與 Boss 解鎖、經驗與升級。此為第一個瀏覽器可玩版本，尚未包含完整 NPC 任務鏈、背包裝備、存檔及多人連線。

## 操作方式

- 桌機：WASD 移動、滑鼠點地移動、點擊怪物選敵並自動射擊、空白鍵選取最近敵人。
- 技能：Q 強力箭（20 MP，5 秒冷卻）；E 多重箭（35 MP，10 秒冷卻）。
- 手機：橫向遊玩，左下虛擬搖桿移動，右下按鈕使用普攻與技能。
- 試煉：擊殺五隻野外魔物後解鎖森林巨獸。刷新頁面會重置目前進度，存檔尚未接入。

## 舊版程式

- 舊版引擎：Three.js r161，原始碼暫留於 `src/` 作為系統移植參考；GitHub Pages 現在部署 Godot Web 版。

## 遊戲服務與資料

- GitHub：https://github.com/harchun/eternal-realm
- 帳號服務：`server/`（Node.js／SQLite API；尚未部署公開 HTTPS）
- 美術資產清單：`assets/art-pipeline/manifest.json`
- 素材規範：只使用來源與授權可核實的現成資產；優先 CC0／Public Domain，不自行建模或製作正式遊戲美術。

## 移植原則

1. Godot 4 為唯一主要新功能開發引擎。
2. 舊版 Three.js 僅維護必要修正，不再擴充遊戲系統。
3. 優先重用已核實授權的角色、怪物、建築、道具與動畫資產。
4. 逐項移植既有資料與遊戲規則，保留存檔相容與伺服器 API。
5. 每階段都要執行引擎驗證與實際操作測試；CI 通過不等同遊戲驗收。
