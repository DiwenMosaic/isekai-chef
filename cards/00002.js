/**
 * 卡牌代号：00002
 * 卡牌名称：🫚 火晶姜
 * 分类：食材
 * 数值：美味 0+1 | 费用/条件：0精力
 * 效果：与**动物**食材烹饪的菜肴美味值+2。
 */
window.ChefGame.registerCard({
  "id": "fire_ginger",
  "name": "火晶姜",
  "icon": "🫚",
  "kind": "ingredient",
  "cost": 0,
  "costType": "stamina",
  "flavor": "辣",
  "tags": [
    "植物",
    "姜科"
  ],
  "baseVal": 0,
  "cookBonus": 1,
  "copyCount": 3,
  "effect": "与**动物**食材烹饪的菜肴美味值+2。",
  "flavorText": "火山灰土壤孕育的赤色根茎，辛香扑鼻。",
  "code": "00002",
  "category": "ingredient"
});
