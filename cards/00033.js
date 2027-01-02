/**
 * 卡牌代号：00033
 * 卡牌名称：🎵 吟游诗人·莉拉
 * 分类：顾客
 * 数值：客流+8 | 费用/条件：要求美味7 / 饱腹2
 * 效果：获得时：抽1张牌。**休息**：抽1张牌。
 */
window.ChefGame.registerCard({
  "id": "c_bard",
  "name": "吟游诗人·莉拉",
  "icon": "🎵",
  "traffic": 8,
  "satiety": 2,
  "req": 7,
  "gold": 20,
  "onServe": "draw1",
  "restSkill": {
    "id": "draw1",
    "label": "休息：抽1张牌",
    "desc": "抽1张牌。"
  },
  "effect": "获得时：抽1张牌。**休息**：抽1张牌。",
  "flavorText": "一顿美食能换来三首传唱王都的民谣。",
  "code": "00033",
  "category": "customer"
,
  effects: [
    { timing: 'onAcquired', optional: false, apply: (ctx) => { ctx.draw(ctx.seat, 1); } },
    { timing: 'onRest', optional: false, apply: (ctx) => { ctx.draw(ctx.seat, 1); } }
  ]
});
