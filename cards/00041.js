/**
 * 卡牌代号：00041
 * 卡牌名称：💎 商队大亨
 * 分类：顾客
 * 数值：客流+13 | 费用/条件：要求美味12 / 饱腹2
 * 效果：**休息**：获得10资金。
 */
window.ChefGame.registerCard({
  "id": "c_merchant",
  "name": "商队大亨",
  "icon": "💎",
  "traffic": 13,
  "satiety": 2,
  "req": 12,
  "gold": 45,
  "restSkill": {
    "id": "gold10",
    "label": "休息：获得10资金",
    "desc": "获得10资金。"
  },
  "effect": "**休息**：获得10资金。",
  "flavorText": "只要菜够香，金币从来不是问题。",
  "code": "00041",
  "category": "customer"
,
  effects: [{ timing: 'onRest', optional: false, apply: (ctx) => { ctx.addGold(ctx.seat, 10); } }]
});
