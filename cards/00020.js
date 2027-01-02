/**
 * 卡牌代号：00020
 * 卡牌名称：🪲 蜜露角虫
 * 分类：野生动物 Lv.1
 * 数值：美味 3+1 | 费用/条件：Lv.1 ATK1/HP2
 * 效果：上菜后客流量+1。
 */
window.ChefGame.registerCard({
  "id": "m_beetle",
  "name": "蜜露角虫",
  "icon": "🪲",
  "level": 1,
  "atk": 1,
  "hp": 2,
  "flavor": "甜",
  "tags": [
    "动物",
    "甲虫"
  ],
  "baseVal": 3,
  "cookBonus": 1,
  "trafficBonusOnServe": 1,
  "effect": "上菜后客流量+1。",
  "code": "00020",
  "category": "monster"
,
  effects: [{ timing: 'onServed', optional: false, apply: (ctx) => { ctx.pendingTraffic(1); } }]
});
