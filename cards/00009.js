/**
 * 卡牌代号：00009
 * 卡牌名称：🐂 黄金角牛
 * 分类：食材
 * 数值：美味 2+2 | 费用/条件：2精力
 * 效果：只用这张食材烹饪的菜肴上菜后，抽1张牌。
 */
window.ChefGame.registerCard({
  "id": "golden_ox",
  "name": "黄金角牛",
  "icon": "🐂",
  "kind": "ingredient",
  "cost": 2,
  "costType": "stamina",
  "flavor": "鲜",
  "tags": [
    "动物",
    "牛科"
  ],
  "baseVal": 2,
  "cookBonus": 2,
  "copyCount": 2,
  "drawOnSoloServe": 1,
  "effect": "只用这张食材烹饪的菜肴上菜后，抽1张牌。",
  "flavorText": "草原王族饲养的灵牛，霜降纹路如金色脉络。",
  "code": "00009",
  "category": "ingredient"
,
  effects: [
    {
      timing: 'onServed',
      optional: false,
      condition: (ctx) => ctx.isCooked && ctx.isSolo,
      apply: (ctx) => { ctx.draw(ctx.seat, 1); }
    }
  ]
});
