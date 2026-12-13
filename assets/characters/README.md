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

## 目前載入策略

src/characters/CharacterAssetLoader.js 會嘗試載入對應 GLB。檔案不存在或載入失敗時，保留遊戲內的幾何替代模型，不會阻止遊戲啟動。

目前尚未提供正式角色 GLB，因此畫面仍會使用 placeholder。匯入正式模型後，還需要逐一驗收比例、朝向、材質、骨架與動畫。
