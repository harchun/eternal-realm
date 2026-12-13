# 怪物模型資產

本專案使用 Three.js r161、glTF 2.0 GLB 格式。怪物模型由 GitHub Pages workflow 在建置時從 Gobkit 官方 manifest 下載，並包含於網站部署產物；原始 GLB 二進位檔不直接提交到 Git repository。

## 正式對應素材

| 遊戲怪物 | 官方模型名稱 | 官方 pack ID | 部署路徑 | 動畫 |
|---|---|---|---|---|
| 灰狼 | Dingo | `gobkit-animal007-pack` | `assets/monsters/wolf.glb` | Idle、Walk、Attack、Dead |
| 森林獸人 | OrcWarbandChampion | `gobkit-human006-pack` | `assets/monsters/orc.glb` | Idle、Walk、Run、Attack、Hit、Death、Special |
| 森林巨獸 Boss | WerewolfCaptain | `gobkit-human011-pack` | `assets/monsters/boss.glb` | Idle、Walk、Run、Attack、Hit、Death、Special |

## 授權與來源

- Gobkit Free Character Pack Vol.3／Free Model Library：CC0 1.0（官方來源頁面與 manifest）。
- 官方素材庫：https://gobkit.com/freebies
- 官方 manifest（下載 URL 的唯一來源）：https://gobkit.com/api/free
- Gobkit CC0 素材頁面：https://gobkit.itch.io/gobkit-free-character-pack-vol-3
- 查核日期：2026-12-14。

CI 只在官方 manifest 明確標示 pack 為 CC0 1.0、模型為 rigged GLB，且動畫片段符合 loader alias 時才下載。建置另檢查 GLB v2 標頭、長度、skin、mesh、內嵌 buffer／image 及動畫片段；檢查不通過就停止部署。

## 程式接線

- `src/characters/MonsterAssetLoader.js` 負責讀取同源 GLB、使用 `SkeletonUtils.clone()` 複製蒙皮模型、依類型調整比例及管理動畫 mixer。
- 怪物 AI 仍由 `index.html` 的 patrol／chase／attack 狀態控制；動畫切換不取代 AI 狀態。
- 載入失敗時保留原有幾何 placeholder，不阻斷遊戲。
- 模型為低多邊形卡通風格，與原本概念圖的寫實風格不同。需要瀏覽器實際驗收比例、朝向、骨架變形、Hit／Attack／Death 動畫、碰撞距離及效能。

## 2026-12-14 部署產物驗證

GitHub Actions run `49141206930` 成功驗證並打包七個 GLB（角色四份、怪物三份）。下載該次 Pages artifact 並檢查內層 TAR，確認以下怪物模型均實際存在：

- Dingo：93,868 bytes；1 mesh、1 skin、4 animations。
- OrcWarbandChampion：542,276 bytes；1 mesh、1 skin、7 animations。
- WerewolfCaptain：531,104 bytes；1 mesh、1 skin、7 animations。

上述結果證明模型檔確實進入該次部署產物；不代表已完成遊戲瀏覽器中的視覺與戰鬥驗收。
