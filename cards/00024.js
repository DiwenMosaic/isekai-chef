/**
 * 卡牌代号：00024
 * 卡牌名称：🦀 翡翠岩蟹
 * 分类：野生动物 Lv.2
 * 数值：美味 8+2 | 费用/条件：Lv.2 ATK3/HP3
 * 效果：直接作为食材上菜时，不占饱腹度。
 */
window.ChefGame.registerCard({
  "id": "m_crab",
  "name": "翡翠岩蟹",
  "icon": "🦀",
  "level": 2,
  "atk": 3,
  "hp": 3,
  "flavor": "咸",
  "tags": [
    "动物",
    "甲壳"
  ],
  "baseVal": 8,
  "cookBonus": 2,
  "freeRawSatiety": true,
  "effect": "直接作为食材上菜时，不占饱腹度。",
  "code": "00024",
  "category": "monster"
,
  effects: [{ timing: 'onCalcRawServe', optional: false, apply: (ctx) => { ctx.setFreeSatiety(); } }]
});
