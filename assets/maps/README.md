# 天堂M／永恆領域 地圖資產

本目錄以 Blockbench 可編輯模型 + Three.js 遊戲場景資料為目標。遊戲本身使用 Three.js 2.5D，單位採 1 world unit = 1 metre。

## 分區原則
- 世界總覽圖只是導航總覽，不直接作為遊玩場景。
- 每個編號區域都是獨立地圖場景，可單獨載入、設定出生點、碰撞、怪物與 NPC。
- 地形位置以同一個亞丁大陸地圖座標規劃固定，區域出口必須對接鄰區入口。
- Blockbench 用於製作低多邊形建築、地標、樹木、岩石、裝飾物；大型自然地形可在 Three.js 程式化組合，並以 glTF/GLB 交付。
- 不把 AI 生成的地圖圖片冒充可編輯 3D 模型。

## 目前第一個可用場景
- `regions/01-gurudin-dungeon.json`：古魯丁地監場景定義（網格、房間、入口、怪物出生區、採集物、出口）。
- `scenes/01-gurudin-dungeon.js`：Three.js 場景生成器，無需外部貼圖即可載入。
- `blockbench/README.md`：Blockbench 建模尺寸、命名與匯出規範。

## 開發流程
1. 使用 Blockbench Browser 建立獨立物件模型。
2. 匯出 glTF/GLB 至對應區域的 `models/`。
3. 場景 JSON 保留座標與遊戲邏輯；模型只負責視覺。
4. Three.js 讀取 GLB 後套用 JSON 中的碰撞與出生點。
5. 區域入口使用一致的 `portalId` 對接，切換場景時保留玩家資料。

## 尚未完成
古魯丁地監的目前版本是可玩的低多邊形 blockout，不是最終美術。之後依總覽圖逐區建立其餘獨立場景，並逐步替換 Blockbench 模型。

## 亞丁主城（首個 HD-2D 場景）

- 區域規格：`regions/capital-city.json`（永久安全區，`allowHostileSpawns=false`）。
- 場景：`src/world/CapitalCityHD2D.js`，由 `index.html` 啟用。
- 基礎佈局與碰撞：`src/world/CapitalCity.js`。
- Blockbench 可編輯來源：`capital-city/blockbench/*.bbmodel`。
- glTF 匯出：`capital-city/models/*.gltf`，由 Three.js GLTFLoader 非同步載入。
- 表面材質：場景啟動時生成像素化石材、屋瓦、石板、草地、木材與水面 CanvasTexture。
- 城市包含王宮、四座瞭望塔、四個城門、護城河橋、中央噴泉、四座花園、教堂、商業建築、市集、燈柱與雕像。
- 城內不配置任何怪物出生點；玩家在主城範圍內不可鎖定敵對目標。
