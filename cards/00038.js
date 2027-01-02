/**
 * 卡牌代号：00038
 * 卡牌名称：✝️ 白银牧师
 * 分类：顾客
 * 数值：客流+10 | 费用/条件：要求美味9 / 饱腹2
 * 效果：获得时：获得1精力。**休息**：解除1件厨具的冻结状态。
 */
window.ChefGame.registerCard({
  "id": "c_cleric",
  "name": "白银牧师",
  "icon": "✝️",
  "traffic": 10,
  "satiety": 2,
  "req": 9,
  "gold": 26,
  "onServe": "stamina1",
  "restSkill": {
    "id": "unfreeze",
    "label": "休息：解除厨具冻结",
    "desc": "解除我方1件厨具的冻结状态，否则获得1精力。"
  },
  "effect": "获得时：获得1精力。**休息**：解除1件厨具的冻结状态。",
  "flavorText": "圣光亦能抚慰疲惫的胃与锅具。",
  "code": "00038",
  "category": "customer"
,
  effects: [
    { timing: 'onAcquired', optional: false, apply: (ctx) => { ctx.gainStamina(ctx.seat, 1); } },
    { timing: 'onRest', optional: false, apply: (ctx) => { if (!ctx.unfreezeCookware(ctx.seat)) ctx.gainStamina(ctx.seat, 1); } }
  ]
});
