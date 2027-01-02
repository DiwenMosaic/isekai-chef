/**
 * 卡牌代号：00012
 * 卡牌名称：🦑 深海魔鱿
 * 分类：食材
 * 数值：美味 3+2 | 费用/条件：2精力
 * 效果：与**姜科**或辣味食材烹饪的菜肴美味值+3。
 */
window.ChefGame.registerCard({
  "id": "deep_squid",
  "name": "深海魔鱿",
  "icon": "🦑",
  "kind": "ingredient",
  "cost": 2,
  "costType": "stamina",
  "flavor": "鲜",
  "tags": [
    "动物",
    "海族"
  ],
  "baseVal": 3,
  "cookBonus": 2,
  "copyCount": 2,
  "effect": "与**姜科**或辣味食材烹饪的菜肴美味值+3。",
  "flavorText": "来自风暴海域的巨型鱿足，鲜味浓烈。",
  "code": "00012",
  "category": "ingredient"
,
  effects: [
    {
      timing: 'onCalcCook',
      optional: false,
      apply: (ctx) => {
        if (ctx.hasTag('石蒜科') || ctx.hasTag('姜科') || ctx.hasFlavor('辣')) {
          ctx.addBonus(3, '【深海魔鱿】美味+3');
        }
      }
    }
  ]
});
