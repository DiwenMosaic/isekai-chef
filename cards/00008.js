/**
 * 卡牌代号：00008
 * 卡牌名称：🥩 岩甲野猪
 * 分类：食材
 * 数值：美味 0+2 | 费用/条件：2精力
 * 效果：直接上菜或单独烹饪时，美味值变成**毒**。与**植物**烹饪时美味值+2。与**动物**烹饪时美味值+2，上菜后从牌组随机将1张**动物**食材加入手牌。
 */
window.ChefGame.registerCard({
  "id": "rock_boar",
  "name": "岩甲野猪",
  "icon": "🥩",
  "kind": "ingredient",
  "cost": 2,
  "costType": "stamina",
  "flavor": "鲜",
  "tags": [
    "动物",
    "猪科"
  ],
  "baseVal": 0,
  "cookBonus": 2,
  "copyCount": 2,
  "rawPoison": true,
  "effect": "直接上菜或单独烹饪时，美味值变成**毒**。与**植物**烹饪时美味值+2。与**动物**烹饪时美味值+2，上菜后从牌组随机将1张**动物**食材加入手牌。",
  "flavorText": "皮糙肉厚的山林豪猪，搭配得当便是顶级大菜。",
  "code": "00008",
  "category": "ingredient"
});
