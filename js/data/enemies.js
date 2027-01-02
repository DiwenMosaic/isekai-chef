/**
 * 5 大强敌与专属技能配置（技能逻辑自包含于 apply(ctx)，由统一引擎 HERO_SKILL 执行）
 */
window.ChefGame.ENEMIES = [
  {
    stage: 1,
    id: 'enemy_baruk',
    name: '巴鲁克',
    title: '暗巷酸汤摊主',
    avatar: '🧔',
    difficulty: '★☆☆☆☆',
    persona: '教学关',
    hasTutorial: true,
    hasHunting: false,
    origin: '王都下城区经营二十年的旧街摊主。',
    flavorText: '“想抢老子的生意？先看看门口坐着谁吧！”',
    skill: {
      name: '贫民窟把戏',
      cost: 0,
      cooldown: 2,
      desc: '消耗0精力：若大厅没有流浪汉，将1名流浪汉加入大厅。',
      apply: (ctx) => { ctx.addVagabondToHall(); }
    }
  },
  {
    stage: 2,
    id: 'enemy_cassius',
    name: '卡修',
    title: '南街铁锅学徒',
    avatar: '🧑‍🍳',
    difficulty: '★★☆☆☆',
    persona: '实战演练',
    hasTutorial: false,
    hasHunting: false,
    origin: '王都南街最努力的年轻铁锅厨师，刚拿到街头厨艺大赛亚军。',
    flavorText: '“听说你刚从巴鲁克那学完了基本功？来和我堂堂正正比一场吧！”',
    skill: {
      name: '铁锅噪响',
      cost: 1,
      cooldown: 2,
      desc: '消耗1精力：下回合大厅所有顾客客流量减半。',
      apply: (ctx) => { ctx.opponent.hallHalved = true; }
    }
  },
  {
    stage: 3,
    id: 'enemy_rena',
    name: '蕾娜',
    title: '绯红林地猎手厨娘',
    avatar: '🏹',
    difficulty: '★★★☆☆',
    persona: '狩猎教学',
    hasTutorial: true,
    hasHunting: true,
    origin: '原B级魔物讨伐小队炊事班长，在边境林地经营篝火炙烤屋。',
    flavorText: '“最顶级的美味不在菜市场，而在魔物的巢穴里。”',
    skill: {
      name: '林地围猎',
      cost: 2,
      cooldown: 2,
      desc: '消耗2精力：随机将1张Lv.1或Lv.2野生动物卡加入手牌。',
      apply: (ctx) => { ctx.grantWildMonsterToHand(ctx.seat, [1, 2]); }
    }
  },
  {
    stage: 4,
    id: 'enemy_samuel',
    name: '塞缪尔',
    title: '白银教会圣餐司厨',
    avatar: '⛪',
    difficulty: '★★★★☆',
    persona: '正式挑战',
    hasTutorial: false,
    hasHunting: true,
    origin: '白银圣典教会首席御膳官，执掌传承三百年的《圣光食谱》。',
    flavorText: '“未经净化的灶火，不配端上圣餐桌。”',
    skill: {
      name: '圣光冷却',
      cost: 2,
      cooldown: 2,
      desc: '消耗2精力：冻结对手1件空闲厨具1回合。',
      apply: (ctx) => { ctx.freezeOpponentCookware(ctx.seat); }
    }
  },
  {
    stage: 5,
    id: 'enemy_galdia',
    name: '绯皇·加尔迪亚',
    title: '黑曜龙庭首席御厨',
    avatar: '🐉',
    difficulty: '★★★★★',
    persona: '最终决战',
    hasTutorial: false,
    hasHunting: true,
    origin: '黑曜龙庭现任首席御厨，本届年度特级厨师桂冠的最大热门。',
    flavorText: '“凡俗的火焰，也敢在龙庭御厨面前摇曳？”',
    skill: {
      name: '御前霸气',
      cost: 3,
      cooldown: 2,
      desc: '消耗3精力：将大厅客流量最高的1名顾客移入自身预约席。',
      apply: (ctx) => { ctx.stealHighestHallCustomerToReserve(ctx.seat); }
    }
  }
];
