/**
 * 卡牌代号：00006
 * 卡牌名称：🍎 霜糖苹果
 * 分类：食材
 * 数值：美味 3+1 | 费用/条件：1精力
 * 效果：上菜后获得1精力。
 */
window.ChefGame.registerCard({
  "id": "frost_apple",
  "name": "霜糖苹果",
  "icon": "🍎",
  "kind": "ingredient",
  "cost": 1,
  "costType": "stamina",
  "flavor": "甜",
  "tags": [
    "植物",
    "水果"
  ],
  "baseVal": 3,
  "cookBonus": 1,
  "copyCount": 2,
  "staminaOnServe": 1,
  "effect": "上菜后获得1精力。",
  "flavorText": "雪山果园结出的脆果，咬下时带着清甜冰霜。",
  "code": "00006",
  "category": "ingredient"
,
  effects: [
    {
      timing: 'onServed',
      optional: false,
      apply: (ctx) => { ctx.gainStamina(ctx.seat, 1); }
    }
  ]
});
