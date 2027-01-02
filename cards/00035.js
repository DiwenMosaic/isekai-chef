/**
 * 卡牌代号：00035
 * 卡牌名称：🧝 精灵弓手
 * 分类：顾客
 * 数值：客流+10 | 费用/条件：要求美味9 / 饱腹2
 * 效果：**休息**：对当前狩猎中的野生动物造成1点伤害。
 */
window.ChefGame.registerCard({
  "id": "c_elf",
  "name": "精灵弓手",
  "icon": "🧝",
  "traffic": 10,
  "satiety": 2,
  "req": 9,
  "gold": 25,
  "restSkill": {
    "id": "huntDmg",
    "label": "休息：狩猎造成1伤",
    "desc": "对当前狩猎中的野生动物造成1点伤害。"
  },
  "effect": "**休息**：对当前狩猎中的野生动物造成1点伤害。",
  "requiresHunting": true,
  "flavorText": "翡翠林地的骄傲，箭矢比餐叉还准。",
  "code": "00035",
  "category": "customer"
,
  effects: [
    {
      timing: 'onRest',
      optional: false,
      apply: (ctx) => { if (!ctx.dealHuntDamage(ctx.seat, 1)) ctx.gainStamina(ctx.seat, 1); }
    }
  ]
});
