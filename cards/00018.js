/**
 * 卡牌代号：00018
 * 卡牌名称：🟢 蜜糖史莱姆
 * 分类：野生动物 Lv.1
 * 数值：美味 4+2 | 费用/条件：Lv.1 ATK1/HP2
 * 效果：上菜后获得1精力。
 */
window.ChefGame.registerCard({
  "id": "m_slime",
  "name": "蜜糖史莱姆",
  "icon": "🟢",
  "level": 1,
  "atk": 1,
  "hp": 2,
  "flavor": "甜",
  "tags": [
    "魔物",
    "胶质"
  ],
  "baseVal": 4,
  "cookBonus": 2,
  "staminaOnServe": 1,
  "effect": "上菜后获得1精力。",
  "code": "00018",
  "category": "monster"
,
  effects: [{ timing: 'onServed', optional: false, apply: (ctx) => { ctx.gainStamina(ctx.seat, 1); } }]
});
