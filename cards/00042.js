/**
 * 卡牌代号：00042
 * 卡牌名称：👑 微服公主
 * 分类：顾客
 * 数值：客流+16 | 费用/条件：要求美味14 / 饱腹2
 * 效果：获得时：获得2精力。
 */
window.ChefGame.registerCard({
  "id": "c_princess",
  "name": "微服公主",
  "icon": "👑",
  "traffic": 16,
  "satiety": 2,
  "req": 14,
  "gold": 50,
  "onServe": "stamina2",
  "effect": "获得时：获得2精力。",
  "flavorText": "厌倦了宫廷冷宴，偷偷溜出王宫觅食。",
  "code": "00042",
  "category": "customer"
,
  effects: [{ timing: 'onAcquired', optional: false, apply: (ctx) => { ctx.gainStamina(ctx.seat, 2); } }]
});
