const MAIN_CHOICES = [
  { id: "trial", label: "新手試煉與下一步" },
  { id: "camp", label: "晨曦營地與安全區" },
  { id: "monsters", label: "魔物與戰利品情報" },
  { id: "warehouse", label: "開啟營地倉庫" },
  { id: "close", label: "告辭" }
];

export function getCampDialogue(topic = "main", progress = {}) {
  const complete = Boolean(progress.questDone);
  const kills = Math.max(0, Math.min(5, Math.floor(Number(progress.kills) || 0)));

  if (topic === "trial") {
    return {
      title: "新手試煉",
      text: complete
        ? "你已完成五隻森林魔物的試煉。森林巨獸的封印已解除，前往北方巢穴前，先整理裝備並準備藥水。"
        : `試煉目標是擊敗五隻森林魔物。目前進度：${kills}／5。史萊姆適合練習基本攻擊，灰狼與獸人會主動追擊，注意觀察攻擊前搖並適時閃避。`,
      choices: [
        { id: "camp", label: "了解營地安全區" },
        { id: "monsters", label: "詢問魔物情報" },
        { id: "main", label: "返回上一層" }
      ]
    };
  }

  if (topic === "camp") {
    return {
      title: "晨曦營地",
      text: "營地中心的金色邊界內是安全區，魔物不會在區內追擊或攻擊你。靠近我後打開角色背包，就能使用營地倉庫；倉庫有 60 格，每格最多存放 99 件同類物品，金幣也能存入保管箱。",
      choices: [
        { id: "warehouse", label: "開啟營地倉庫" },
        { id: "trial", label: "查看新手試煉" },
        { id: "main", label: "返回上一層" }
      ]
    };
  }

  if (topic === "monsters") {
    return {
      title: "魔物與戰利品",
      text: "史萊姆可能留下核心或生鏽長劍；灰狼會掉落毛皮，也有機會留下皮甲；獸人可能留下徽記或鐵甲。森林巨獸會保證掉落巨獸之心與勇氣戒指。地上的戰利品要靠近才會拾取，記得確認背包空間。",
      choices: [
        { id: "trial", label: "查看試煉進度" },
        { id: "camp", label: "返回營地情報" },
        { id: "main", label: "返回上一層" }
      ]
    };
  }

  return {
    title: "守衛隊長・洛恩",
    text: complete
      ? "做得好，冒險者。你已完成新手試煉，森林深處的巨獸巢穴已經開啟。你還需要什麼情報？"
      : "冒險者，歡迎來到晨曦營地。先熟悉安全區，再完成森林試煉；準備好裝備與藥水，才能面對更深處的威脅。",
    choices: MAIN_CHOICES
  };
}
