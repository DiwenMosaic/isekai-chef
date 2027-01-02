/**
 * 卡牌代号：00026
 * 卡牌名称：🐉 赤焰幼龙
 * 分类：野生动物 Lv.3
 * 数值：美味 11+5 | 费用/条件：Lv.3 ATK4/HP3
 * 效果：上菜后客流量+5。
 */
window.ChefGame.registerCard({
  "id": "m_drake",
  "name": "赤焰幼龙",
  "icon": "🐉",
  "level": 3,
  "atk": 4,
  "hp": 3,
  "flavor": "辣",
  "tags": [
    "龙族",
    "传说"
  ],
  "baseVal": 11,
  "cookBonus": 5,
  "trafficBonusOnServe": 5,
  "effect": "上菜后客流量+5。",
  "code": "00026",
  "category": "monster"
,
  effects: [{ timing: 'onServed', optional: false, apply: (ctx) => { ctx.pendingTraffic(5); } }]
});
