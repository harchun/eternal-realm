# 永恆領域：黎明之境

**正式開發引擎：Godot 4.8 stable。**

Repository root 的 `project.godot` 是 Godot 專案入口；主要場景位於 `godot/scenes/main.tscn`，遊戲邏輯使用 GDScript。Three.js 網頁版暫時保留作為舊版參考與過渡期間的既有可玩版本，不再作為新功能的主要開發目標。

## Godot 4 開發

- 引擎設定：`project.godot`
- 主場景：`godot/scenes/main.tscn`
- 玩家場景：`godot/scenes/player.tscn`
- 玩家控制器：`godot/scripts/player_controller.gd`
- 移植進度：`DEVELOPMENT.md`

使用 Godot 4.8 stable 開啟 repository 根目錄即可載入專案。現階段已建立主場景、角色物理控制器、WASD、滑鼠／觸控點地移動、地面碰撞與跟隨鏡頭；正式角色 GLB、世界地圖、戰鬥與 UI 尚在移植，不能視為完整可玩版本。

## 舊版遊戲（過渡期間保留）

- 舊版網址：https://harchun.github.io/eternal-realm/
- 舊版引擎：Three.js r161
- 舊版系統包含角色建立、戰鬥、怪物 AI、任務、背包、裝備與單機副本。
- 舊版資料與功能會逐步移植到 Godot；在 Godot 版完成驗收前，不會刪除舊版。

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
