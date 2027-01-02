/**
 * 卡牌代号：00040
 * 卡牌名称：🦁 冒险者公会会长
 * 分类：顾客
 * 数值：客流+14 | 费用/条件：要求美味13 / 饱腹3
 * 效果：**休息**：获得2精力。
 */
window.ChefGame.registerCard({
  "id": "c_guildmaster",
  "name": "冒险者公会会长",
  "icon": "🦁",
  "traffic": 14,
  "satiety": 3,
  "req": 13,
  "gold": 40,
  "restSkill": {
    "id": "gainSta2",
    "label": "休息：获得2精力",
    "desc": "获得2精力。"
  },
  "effect": "**休息**：获得2精力。",
  "flavorText": "曾单手斩下岩龙首级的传奇豪杰。",
  "code": "00040",
  "category": "customer"
,
  effects: [{ timing: 'onRest', optional: false, apply: (ctx) => { ctx.gainStamina(ctx.seat, 2); } }]
});
