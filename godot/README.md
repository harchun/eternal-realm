# 永恆領域：黎明之境 — Godot 4 移植工作區

此資料夾是正式 Godot 4 移植線。現有 Three.js 網頁版繼續保留於主線與既有部署，不會在移植完成前被覆蓋。

## 開發基準

- Engine: Godot 4.x
- Renderer: Compatibility（優先兼顧 Android、iOS 與 WebGL 相容性；後續依目標裝置效能驗證）
- Main scene: `res://scenes/main.tscn`
- Entry script: `res://scripts/main.gd`
- Art: 優先沿用專案已登記且授權合格的 GLB/glTF 素材，不自行建模。
- Gameplay code: 移植為獨立 Node、Resource 與 Autoload，不把規則塞進主場景。

## 移植原則

1. 舊版持續可遊玩，Godot 移植先在獨立分支進行。
2. 先盤點並定義資料契約，再逐系統移植；不可只做空場景就宣稱完成。
3. 角色、怪物、場景資產沿用現有 GLB，檢查材質、骨架、動畫、比例與碰撞。
4. 先完成可啟動主場景、輸入、角色控制器、相機、資源載入與地圖，再移植戰鬥、AI、任務、背包及存檔。
5. 帳號伺服器 API 維持獨立，Godot 客戶端透過 HTTPRequest 串接。
6. 每個階段需有可執行測試；未實機或瀏覽器驗收不得標記為已驗收。

## 目前狀態

- [x] 建立獨立 Godot 4 專案骨架與主場景。
- [ ] 導入並驗證既有角色／怪物／建築 GLB 資產。
- [ ] 建立輸入、角色控制器、相機與碰撞。
- [ ] 移植主城與野外地圖。
- [ ] 移植怪物 AI、戰鬥、技能與掉落。
- [ ] 移植任務、背包、裝備、商店與存檔。
- [ ] 串接帳號 API 與雲端角色資料。
- [ ] Android／iOS／Web 匯出與實機效能驗收。
