# 角色模型資產規格

本專案使用 Three.js r161，角色模型以 GLB（glTF 2.0 binary）交付。

## 目錄與檔名

    assets/characters/
      knight/knight.glb
      archer/archer.glb
      mage/mage.glb
      prince/prince.glb

## 建模交付規格

- 單位：公尺；角色站立時腳底位於地面原點附近。
- 朝向：角色正面朝本地 +Z；Y 軸向上。
- 比例：模型匯入後會自動依包圍盒高度縮放至約 1.9 個遊戲單位。
- 格式：GLB，包含網格、材質、貼圖與骨架。
- 材質：建議使用 PBR（金屬度／粗糙度）；貼圖使用相對路徑並打包進 GLB。
- 骨架：每個角色使用一致的骨架命名規則，方便共用動畫。
- 動畫片段名稱：Idle、Walk（或 Run）、Attack。大小寫不拘。
- 動畫：Idle 循環；Walk 循環；Attack 單次播放。
- 優化：控制骨骼數、材質數與貼圖尺寸；避免不必要的隱藏網格。

## 目前資產現況（2026-12-14）

- 四職業角色已配置 CC0 1.0 rigged GLB：騎士 KnightCaptain、弓箭手 Archer、法師 Priestess、王子 King。
- 角色模型與三種怪物模型由 GitHub Pages workflow 在部署時從 Gobkit 官方 manifest 取得並檢查，再打包到 Pages artifact；GLB 二進位檔目前不直接提交到 Git repository。
- 角色路徑：`assets/characters/knight/knight.glb`、`archer/archer.glb`、`mage/mage.glb`、`prince/prince.glb`。
- 這些素材是輕量低多邊形卡通風格，不是 Meshy 原始概念圖的寫實外觀。
- GLB 下載、結構、骨架與動畫片段已通過 CI；仍需在遊戲瀏覽器驗收人物比例、朝向、材質、貼地、動畫自然度及手機效能。

## 目前載入策略

`src/characters/CharacterAssetLoader.js` 由職業資料讀取同源 GLB 路徑；模型載入失敗時保留幾何替代模型，不會阻止遊戲啟動。正式模型包含 Idle、Walk／Run、Attack、Hit、Death、Special；載入器依職業 alias 對應動畫並建立 mixer。

## 2026-12-13 角色資產製作紀錄

- 首個製作角色：騎士（作為四職業共用美術品質基準）。
- 概念圖：Meshy Nano Banana 2 Lite 生成，完整全身 T-Pose、灰色背景、深鋼色與金色裝甲、森林綠披風。
- 概念圖來源：`https://api.meshy.ai/misc/cdn-images/ea24d95e-cb5b-4f77-924c-8150f4c662ee/uploads/image_01a27018-94b5-72e1-b1b7-80488115a895_0.png`
- 3D 任務：Meshy `meshy-t2.5`，目標 15,000 faces，T-Pose，使用 `meshy-n1` 貼圖。
- 任務 ID：`01a27018-f9a8-771a-bdea-1d86bc282573`
- 目前狀態：SUCCEEDED（100%）；模型已生成，回報尺寸約 0.884 × 0.951 × 0.323。嘗試下載 GLB 時 Meshy 回覆需升級方案才能下載，因此尚未取得檔案，不能匯入遊戲。
- 取得可下載模型後：檢查網格、材質、方向、比例與可綁骨架性，再下載 GLB 放入 `assets/characters/knight/knight.glb`。

- 下載限制紀錄：2026-12-13 呼叫 GLB 匯出時，Meshy 回覆「Please upgrade plan to download models」。目前保留任務供後續處理，不額外消耗生成額度。


## 免費替代模型候選（2026-12-14）

Meshy 已生成的騎士模型目前受方案限制，無法免費匯出 GLB。以下候選素材經來源頁面確認有明確 CC0 授權，但尚未下載、檢視檔案或整合，暫不視為專案正式資產：

1. **Kay Lousberg / Kitpile — Knight**
   - 頁面：`https://kitpile.com/en/assets/knight-18`
   - 授權：CC0 1.0；頁面標示可商用、免署名。
   - 規格：GLB 約 949 KB、約 5,800 triangles、25 個動畫片段。
   - 內容：全身板甲、面甲頭盔、紅披風；美術風格為低多邊形。
2. **Gobkit Free Character Pack Vol.3**
   - 頁面：`https://gobkit.itch.io/gobkit-free-character-pack-vol-3`
   - 授權：CC0 1.0；頁面標示可商用、免署名。
   - 內容：8 個角色，含 Knight Captain、Archer、Footman、Heavy Warrior、King 等；共用骨架，含 Idle、Walk、Run、Death、Hit、Attack、Special 動畫。
   - GLB manifest：`https://gobkit.com/api/free`；必須依 manifest 原樣使用模型 URL，不可自行猜測路徑。
3. **KayKit Adventurers 角色包**
   - 頁面：`https://tyrbo.ai/free-game-assets/kaykit-character-pack-adventurers`
   - 授權：CC0 1.0；下載需要免費帳號。
   - 內容：多職業角色及共用動畫資源。

### 2026-12-14 載入器準備

- `src/characters/CharacterAssetLoader.js` 現在支援職業資料提供 `modelUrl`，以便測試合法的外部 GLB；若沒有 `modelUrl`，仍會從專案內的 `model` 相對路徑載入。
- Gobkit 官方說明其免費模型為 CC0 1.0、GLB、CORS 開放，並建議以 `SkeletonUtils.clone()` 複製蒙皮角色；正式版本仍應下載後放入專案，不建議長期依賴第三方 CDN。
- 本次尚未取得模型二進位檔，也未設定任何職業使用外部網址；載入器程式更新不代表角色資產已整合。

## 2026-12-14 外部騎士模型測試接線

- 官方 manifest `https://gobkit.com/api/free` 的 `glbs[]` 清單列有 `https://gobkit.com/freebies/human003/KnightCaptain.glb`；該來源頁面聲明免費模型庫採 CC0 1.0。參考：`https://gobkit.com/freebies`。
- `src/data/CharacterCatalog.js` 的騎士職業目前使用此遠端 `modelUrl` 作為測試來源；模型檔尚未下載到 repository，未經遊戲瀏覽器實測前不視為正式整合。
- 需驗證：GLB 是否成功載入、人物比例與朝向、材質顯示、Idle/Walk/Attack 動畫名稱與播放、手機端載入時間。若遠端服務不可用，loader 應保留 placeholder。

## 後續驗證要求

- 實際取得 GLB 檔案後，檢查檔案可讀、網格、材質、骨架、動畫名稱、尺寸及 +Z 朝向。
- 確認角色風格與《永恆領域：黎明之境》美術方向相容，再決定是否作為正式資產。
- 若使用外部免費素材，保留原作者、來源網址、授權版本與取得日期。
- 未下載及實測前，角色仍維持 placeholder；B01 不得標記完成。


## 2026-12-14：四職業 CC0 角色素材導入（建置流程）

本專案現採用 **Gobkit Free Character Pack Vol.3** 作為免費角色資產來源。官方 pack manifest 標示 CC0 1.0、rigged GLB、30 FPS，四職業對應如下：

| 遊戲職業 | 素材角色 | 專案部署路徑 |
|---|---|---|
| 騎士 | KnightCaptain | `assets/characters/knight/knight.glb` |
| 弓箭手 | Archer | `assets/characters/archer/archer.glb` |
| 法師 | Priestess | `assets/characters/mage/mage.glb` |
| 王子 | King | `assets/characters/prince/prince.glb` |

官方 pack 列出的動畫片段為 Idle、Walk、Run、Death、Hit、Attack、Special。模型為同一角色包的低多邊形人物，並非先前 Meshy 概念圖的寫實外觀；目前作為可運作的正式 rigged 角色素材基礎，後續仍可依美術方向替換或客製化。

**資產取得方式：** `.github/workflows/pages.yml` 在 GitHub Pages 建置時讀取 Gobkit 官方 manifest，只接受 manifest 中標示 CC0 1.0、rigged 且格式為 GLB 的指定角色，再下載至部署 artifact 的上述路徑。下載後會驗證 GLB v2 標頭、檔案長度、skin 與 animation 區塊。二進位檔目前不直接提交到 Git repository，避免把部署來源與程式碼檔案混在一起；GitHub Pages 產物會包含這些同源模型。

- 官方素材庫與授權說明：https://gobkit.com/freebies
- 官方清單（唯一下載 URL 來源）：https://gobkit.com/api/free
- 角色包頁面：https://gobkit.itch.io/gobkit-free-character-pack-vol-3
- 授權：CC0 1.0；來源頁面聲明可商用、修改與再散布，免署名。
- 檢視日期：2026-12-14。

**驗收狀態：** 目前已完成職業資料路徑與 Pages 建置下載／檢查程式。仍須確認 GitHub Actions 首次成功下載四個模型，並在瀏覽器驗證模型外觀、比例、朝向、材質、骨架及動畫播放；在此之前 B01 不標記為已驗收。


## 2026-12-14：首次 Pages 模型下載與打包驗證結果

- GitHub Actions run：`49138339078`，整體部署成功；模型下載與驗證、Pages artifact 上傳、Pages deploy 六個主要步驟均成功。
- 建置 log 實際回報四個模型均為 1 mesh、1 skin、7 animations：KnightCaptain 441,204 bytes、Archer 429,336 bytes、Priestess 417,972 bytes、King 442,936 bytes。
- 已下載該次 `github-pages` artifact 並檢查內層 TAR，確認四個 GLB 都實際存在於各職業路徑；不是僅有遠端 URL 或僅通過 manifest 查詢。
- GLB 內動畫片段實際名稱：Attack、Death、Hit、Idle、Run、Walk、Special（不同檔案排序可能不同）。弓箭手 Attack 約 1.767 秒，其餘職業約 0.9 秒；Death 約 1.367 秒、Hit 約 0.533 秒。
- B01 素材下載與部署打包驗證已完成；仍需遊戲瀏覽器中的人物視覺、比例、面向與材質驗收，故不標記為已驗收。


## 2026-12-14：角色模型檔案檢視

- 已從最新 Pages artifact 取出四個 GLB，使用 GLB parser 與 mesh scene graph 檢視網格、材質、根節點變換及動畫清單。
- 四個模型均為輕量低多邊形、貼圖已嵌入 GLB，具備骨架與七個動畫片段；目前美術風格是卡通化低多邊形，不是寫實角色。
- 模型根節點含比例與座標旋轉，載入器會以世界包圍盒高度統一縮放至約 1.9 遊戲單位，並將包圍盒底部對齊玩家根節點。
- 透過網格與材質資料製作了正面靜態預覽；動畫播放、第三人稱實際畫面與面向仍待瀏覽器驗收。
- 本次正式模型選擇優先以免費可商用 CC0、已含骨架與動畫、可由 CI 穩定取得為基準。若未來需要更寫實的美術風格，可替換成符合授權且可實際打包的模型，不讓遊戲再次依賴無法匯出的付費生成檔。


## 2026-12-14 B03／B04 程式驗證

- 四職業成長統一由 `src/data/JobProgression.js` 計算，包含等級成長與裝備攻擊／防禦／生命加成。
- 玩家平面移動由 `src/data/PlayerMovement.js` 處理，包含斜向正規化、搖桿死區及場景座標邊界。
- GitHub Pages workflow 會對兩個純邏輯模組執行 Node.js regression tests；測試通過仍不取代遊戲內角色及觸控驗收。
