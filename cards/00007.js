/**
 * 卡牌代号：00007
 * 卡牌名称：🍗 平原咕咕鸡
 * 分类：食材
 * 数值：美味 1+1 | 费用/条件：1精力
 * 效果：与**石蒜科**或**姜科**食材烹饪的菜肴美味值+2。
 */
window.ChefGame.registerCard({
  "id": "plains_chicken",
  "name": "平原咕咕鸡",
  "icon": "🍗",
  "kind": "ingredient",
  "cost": 1,
  "costType": "stamina",
  "flavor": "鲜",
  "tags": [
    "动物",
    "雉科"
  ],
  "baseVal": 1,
  "cookBonus": 1,
  "copyCount": 3,
  "effect": "与**石蒜科**或**姜科**食材烹饪的菜肴美味值+2。",
  "flavorText": "王都农庄常见的健步走地禽，肉质紧实。",
  "code": "00007",
  "category": "ingredient"
});
