/**
 * 卡牌代号：00001
 * 卡牌名称：🌿 月光葱
 * 分类：食材
 * 数值：美味 0+1 | 费用/条件：0精力
 * 效果：与**动物**食材烹饪的菜肴美味值+2。
 */
window.ChefGame.registerCard({
  "id": "moon_scallion",
  "name": "月光葱",
  "icon": "🌿",
  "kind": "ingredient",
  "cost": 0,
  "costType": "stamina",
  "flavor": "鲜",
  "tags": [
    "植物",
    "石蒜科"
  ],
  "baseVal": 0,
  "cookBonus": 1,
  "copyCount": 3,
  "effect": "与**动物**食材烹饪的菜肴美味值+2。",
  "flavorText": "在月色下凝露生长的香葱，是解腥提鲜的常用配料。",
  "code": "00001",
  "category": "ingredient"
});
