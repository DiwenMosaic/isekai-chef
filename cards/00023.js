/**
 * 卡牌代号：00023
 * 卡牌名称：🦉 霜翼雪鸮
 * 分类：野生动物 Lv.2
 * 数值：美味 6+3 | 费用/条件：Lv.2 ATK2/HP3
 * 效果：上菜后抽2张牌。
 */
window.ChefGame.registerCard({
  "id": "m_owl",
  "name": "霜翼雪鸮",
  "icon": "🦉",
  "level": 2,
  "atk": 2,
  "hp": 3,
  "flavor": "鲜",
  "tags": [
    "动物",
    "羽族"
  ],
  "baseVal": 6,
  "cookBonus": 3,
  "drawOnServe": 2,
  "effect": "上菜后抽2张牌。",
  "code": "00023",
  "category": "monster"
,
  effects: [{ timing: 'onServed', optional: false, apply: (ctx) => { ctx.draw(ctx.seat, 2); } }]
});
