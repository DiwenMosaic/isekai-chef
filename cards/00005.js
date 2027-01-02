/**
 * 卡牌代号：00005
 * 卡牌名称：🍍 星辉菠萝
 * 分类：食材
 * 数值：美味 2+0 | 费用/条件：1精力
 * 效果：直接作为食材上菜时，不占饱腹度。上菜后抽1张牌。
 */
window.ChefGame.registerCard({
  "id": "star_pineapple",
  "name": "星辉菠萝",
  "icon": "🍍",
  "kind": "ingredient",
  "cost": 1,
  "costType": "stamina",
  "flavor": "甜",
  "tags": [
    "植物",
    "水果"
  ],
  "baseVal": 2,
  "cookBonus": 0,
  "copyCount": 2,
  "freeRawSatiety": true,
  "drawOnServe": 1,
  "effect": "直接作为食材上菜时，不占饱腹度。上菜后抽1张牌。",
  "flavorText": "果肉宛如星屑般甘甜，是宴会常见的开胃圣品。",
  "code": "00005",
  "category": "ingredient"
,
  effects: [
    {
      timing: 'onCalcRawServe',
      optional: false,
      apply: (ctx) => { ctx.setFreeSatiety(); }
    },
    {
      timing: 'onServed',
      optional: false,
      apply: (ctx) => { ctx.draw(ctx.seat, 1); }
    }
  ]
});
