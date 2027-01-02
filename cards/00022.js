/**
 * 卡牌代号：00022
 * 卡牌名称：🐗 狂暴铁牙猪
 * 分类：野生动物 Lv.2
 * 数值：美味 7+3 | 费用/条件：Lv.2 ATK3/HP2
 * 效果：上菜后客流量+2。
 */
window.ChefGame.registerCard({
  "id": "m_boar",
  "name": "狂暴铁牙猪",
  "icon": "🐗",
  "level": 2,
  "atk": 3,
  "hp": 2,
  "flavor": "鲜",
  "tags": [
    "动物",
    "猪科"
  ],
  "baseVal": 7,
  "cookBonus": 3,
  "trafficBonusOnServe": 2,
  "effect": "上菜后客流量+2。",
  "code": "00022",
  "category": "monster"
,
  effects: [{ timing: 'onServed', optional: false, apply: (ctx) => { ctx.pendingTraffic(2); } }]
});
