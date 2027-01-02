/**
 * 卡牌代号：00019
 * 卡牌名称：🐇 长耳草兔
 * 分类：野生动物 Lv.1
 * 数值：美味 3+2 | 费用/条件：Lv.1 ATK2/HP1
 * 效果：上菜后抽1张牌。
 */
window.ChefGame.registerCard({
  "id": "m_rabbit",
  "name": "长耳草兔",
  "icon": "🐇",
  "level": 1,
  "atk": 2,
  "hp": 1,
  "flavor": "鲜",
  "tags": [
    "动物",
    "兔科"
  ],
  "baseVal": 3,
  "cookBonus": 2,
  "drawOnServe": 1,
  "effect": "上菜后抽1张牌。",
  "code": "00019",
  "category": "monster"
,
  effects: [{ timing: 'onServed', optional: false, apply: (ctx) => { ctx.draw(ctx.seat, 1); } }]
});
