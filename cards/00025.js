/**
 * 卡牌代号：00025
 * 卡牌名称：🐻 蜜巢熊怪
 * 分类：野生动物 Lv.2
 * 数值：美味 9+3 | 费用/条件：Lv.2 ATK4/HP2
 * 效果：上菜后客流量+3。
 */
window.ChefGame.registerCard({
  "id": "m_bear",
  "name": "蜜巢熊怪",
  "icon": "🐻",
  "level": 2,
  "atk": 4,
  "hp": 2,
  "flavor": "甜",
  "tags": [
    "动物",
    "熊科"
  ],
  "baseVal": 9,
  "cookBonus": 3,
  "trafficBonusOnServe": 3,
  "effect": "上菜后客流量+3。",
  "code": "00025",
  "category": "monster"
,
  effects: [{ timing: 'onServed', optional: false, apply: (ctx) => { ctx.pendingTraffic(3); } }]
});
