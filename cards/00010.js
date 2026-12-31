/**
 * 卡牌代号：00010
 * 卡牌名称：🌶️ 龙息辣椒
 * 分类：食材
 * 数值：美味 1+3 | 费用/条件：1精力
 * 效果：与**动物**或**龙族**烹饪时触发**龙炎烤肉**（美味值+4，上菜后客流量+3）。
 */
window.ChefGame.registerCard({
  "id": "dragon_pepper",
  "name": "龙息辣椒",
  "icon": "🌶️",
  "kind": "ingredient",
  "cost": 1,
  "costType": "stamina",
  "flavor": "辣",
  "tags": [
    "植物",
    "茄科"
  ],
  "baseVal": 1,
  "cookBonus": 3,
  "copyCount": 2,
  "effect": "与**动物**或**龙族**烹饪时触发**龙炎烤肉**（美味值+4，上菜后客流量+3）。",
  "flavorText": "生长在龙巢边缘的炎晶辣果，入口如灼热龙息。",
  "code": "00010",
  "category": "ingredient"
});
