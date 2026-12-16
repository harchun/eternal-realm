# 角色與怪物模型資產

本專案使用 Three.js r161，角色與怪物採用授權合格的現成 GLB／glTF 素材。**禁止自行建模、修改網格或用程式幾何製作正式角色。**規範見 docs/art-pipeline/ASSET-ONLY-POLICY.md。

## 現有角色素材
| 職業 | 現成素材 | 部署路徑 | 動畫 |
|---|---|---|---|
| 騎士 | Gobkit KnightCaptain | assets/characters/knight/knight.glb | Idle、Walk、Run、Death、Hit、Attack、Special |
| 弓箭手 | Gobkit Archer | assets/characters/archer/archer.glb | 同上 |
| 法師 | Gobkit Priestess | assets/characters/mage/mage.glb | 同上 |
| 王子 | Gobkit King | assets/characters/prince/prince.glb | 同上 |

## 現有怪物素材
| 怪物 | 現成素材 | 部署路徑 | 動畫 |
|---|---|---|---|
| 灰狼 | Gobkit Dingo | assets/monsters/wolf.glb | Idle、Walk、Attack、Dead |
| 森林獸人 | Gobkit OrcWarbandChampion | assets/monsters/orc.glb | Idle、Walk、Run、Attack、Hit、Death、Special |
| 森林巨獸 Boss | Gobkit WerewolfCaptain | assets/monsters/boss.glb | 同上 |

## 來源與授權
- 發布者：Gobkit。
- 素材包：Gobkit Free Character Pack Vol.3／Free Model Library。
- 授權：官方素材頁及 manifest 標示 CC0 1.0；整合前仍須以目前官方資料再次核對。
- 官方素材庫：https://gobkit.com/freebies
- 官方 manifest：https://gobkit.com/api/free
- 素材包：https://gobkit.itch.io/gobkit-free-character-pack-vol-3
- 取得方式：GitHub Pages workflow 依官方 manifest 下載，檢查 GLB v2、mesh、skin 與動畫，再打包至 Pages artifact。GLB 目前不直接提交 repository。
- 查核紀錄：2026-12-14；部署 artifact 曾驗證四個職業模型與三個怪物模型存在。此紀錄不取代新版本部署與瀏覽器驗收。

## 載入與驗收
- CharacterAssetLoader.js 與 MonsterAssetLoader.js 負責同源 GLB 載入、蒙皮模型複製及動畫 mixer。
- AI、戰鬥、碰撞、生命值與掉落邏輯保持在遊戲系統，不放入模型資產。
- 驗收必須涵蓋人物比例、面向、貼地、材質、Idle／Walk／Attack／Hit／Death 播放及手機效能。
- 載入失敗的 placeholder 只作開發備援，不可當成正式角色美術。

## 後續角色素材規則
- 只可替換成授權清楚的現成角色模型與既有動畫。
- 不製作新骨架、不重拓樸、不自行綁骨、不自行製作動畫；若現成模型缺少必要動畫，尋找同授權的既有動畫包或相容角色套件。
- 每項素材記錄作者、來源 URL、授權、版本、取得日期及檔案雜湊。