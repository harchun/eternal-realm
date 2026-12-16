# 美術素材完整企劃與執行路線

## 目標與硬性規則
- 遊戲方向：HD-2D + 2.5D 等角 MMORPG。
- 所有正式美術使用已存在、授權合格的現成素材；不自行建模、不修改網格、不製作骨架或自製 3D 動畫。
- 我負責來源搜尋、授權查核、下載、依賴整理、載入整合、效能檢查、CI、部署與驗收紀錄。
- 模型只負責視覺；碰撞、導航、怪物刷新、NPC 行為、傳送與安全區仍由遊戲資料和系統控制。
- 優先同作者／同素材包，使用共用 atlas 降低材質切換與手機負載。

## 素材來源矩陣
| 範圍 | 素材來源 | 用途 | 進度 |
|---|---|---|---|
| 玩家與怪物 | 現有 Gobkit CC0 rigged GLB | 四職業、狼、獸人、Boss | 已接入；待遊戲內動畫驗收 |
| 主城 | KayKit Medieval Hexagon Pack | 王宮、行會、市集、旅店、教堂、民宅、城塔、樹木 | 10 個模型已接入載入流程；待 CI／瀏覽器驗收 |
| 地監 | KayKit Dungeon Pack | 模組牆、地板、柱、門、樓梯、箱子、木桶、陷阱 | 官方 CC0 已查核；待下載整合 |
| 野外 | KayKit Forest Nature Pack | 樹、灌木、草叢、岩石、地表 | 官方 CC0 已查核；待下載整合 |
| NPC | KayKit Character Pack: Adventurers | 守衛、商人、旅人、任務 NPC | 官方 CC0，免費版角色 rigged／animated；待接入 |
| 武器與道具 | KayKit Dungeon Pack、RPG Tools Bits、Resource Bits | 武器、工具、礦石、木材、寶箱、掉落物 | 官方 CC0 已查核；待整合 |
| UI | CC0 圖示與 sprite packs | 背包、技能、裝備、地圖、任務、商店 | 待搜尋與授權查核 |
| 音效／音樂 | CC0 或明確可商用素材庫 | 戰鬥、腳步、怪物、環境、BGM | 待搜尋與授權查核 |

## 執行階段
### ART-00 資產治理
- [x] 禁止建模政策與授權 manifest。
- [x] CI 美術政策測試。
- [ ] 清理舊 Blockbench 文件、模型登錄與停用產線；保留歷史 commit，但不再部署或引用。
- [ ] 所有素材記錄作者、來源、授權、版本、檔案雜湊、依賴與用途。

### ART-01 主城
- [x] 查核 KayKit Medieval Hexagon Pack 官方 CC0。
- [x] Pages 自動下載 GLTF、BIN、atlas texture 與授權文件。
- [x] 8 種建築與 2 種樹木接入主城 GLTF 載入流程。
- [ ] 以現成素材替換剩餘城牆、城門、橋、噴泉、路燈、花園、攤位及裝飾。
- [ ] 驗收尺寸、朝向、貼地、遮擋、碰撞與手機效能。

### ART-02 古魯丁地監
- [ ] 取得 KayKit Dungeon Pack 免費 CC0 版。
- [ ] 盤點牆、地板、轉角、柱、門、樓梯、道具與貼圖。
- [ ] 依現有地監 JSON 房間格網組裝素材，不改變出生點、門、出口與怪物刷新資料。
- [ ] 保留碰撞、導航、掉落、副本狀態機並加入 GLTF 依賴測試。

### ART-03 野外
- [ ] 取得 KayKit Forest Nature Pack 免費 CC0 版。
- [ ] 分類森林、草地、岩地、道路、水域的樹木、灌木、草、岩石及地表素材。
- [ ] 按區域佈置現成資產，保留地圖座標與玩法資料。
- [ ] 加入視距裁切、共用材質、載入與手機效能檢查。

### ART-04 NPC 與生物
- [ ] 取得 KayKit Adventurers 免費 CC0 角色。
- [ ] 接入 NPC 對話、商店、倉庫、任務與巡邏系統。
- [ ] 驗收 Gobkit 玩家與怪物的 idle、walk、attack、hit、death 轉換。
- [ ] 尋找同風格村民、守衛、商人與怪物現成素材；不自製模型或動畫。

### ART-05 道具、裝備、UI、音效
- [ ] 以現成模型替換武器、防具、採集物、箱子與掉落物。
- [ ] 以授權清楚的現成圖示素材替換臨時 UI 圖示。
- [ ] 補齊戰鬥、環境、天氣、介面音效及音樂。
- [ ] 視覺 ID 綁定既有 item ID，不破壞背包、裝備與存檔契約。

### ART-06 整體驗收
- [ ] 所有正式美術均列入 manifest。
- [ ] 驗證 GLTF、BIN、貼圖、材質、mesh、skin、動畫與授權文件。
- [ ] 檢查載入時間、記憶體、draw calls、材質數與手機幀率。
- [ ] 每個場景完成瀏覽器驗收後才標記已驗收。

## 技術整合規範
1. Pages workflow 從官方公開來源下載素材，將模型與所有 BIN／貼圖依賴納入部署 artifact；遊戲 runtime 不依賴第三方 CDN。
2. 下載後驗證 GLTF JSON、buffer 長度、texture URI 與依賴檔案。
3. 載入失敗需明確記錄並保留可玩性，不得靜默顯示空場景。
4. 不以模型 mesh 自動改寫碰撞、安全區或地圖規則。
5. 重複使用模型時共用 geometry/material，避免重複載入。
6. 未經瀏覽器實機驗收的資產保持「待驗收」。

## 已查核官方來源
- Medieval Hexagon: https://kaylousberg.itch.io/kaykit-medieval-hexagon
- Medieval Hexagon source: https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0
- Dungeon Pack: https://kaylousberg.itch.io/kaykit-dungeon-pack
- Forest Nature Pack: https://kaylousberg.itch.io/kaykit-forest
- Adventurers: https://kaylousberg.itch.io/kaykit-adventurers
- Character Animations: https://kaylousberg.itch.io/kaykit-character-animations
- RPG Tools Bits: https://kaylousberg.itch.io/rpg-tools-bits
- Resource Bits: https://kaylousberg.itch.io/resource-bits

上述官方頁面標示免費版本為 CC0；實際下載時仍須核對該版本的 LICENSE 與檔案內容。付費 Extra／Source 素材不列入免費部署清單，除非已合法取得。
