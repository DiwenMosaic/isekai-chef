/**
 * 卡牌代号：00028
 * 卡牌名称：🐙 深渊触须
 * 分类：野生动物 Lv.3
 * 数值：美味 14+4 | 费用/条件：Lv.3 ATK5/HP3
 * 效果：上菜后客流量+4。
 */
window.ChefGame.registerCard({
  "id": "m_kraken",
  "name": "深渊触须",
  "icon": "🐙",
  "level": 3,
  "atk": 5,
  "hp": 3,
  "flavor": "咸",
  "tags": [
    "海魔",
    "传说"
  ],
  "baseVal": 14,
  "cookBonus": 4,
  "trafficBonusOnServe": 4,
  "effect": "上菜后客流量+4。",
  "code": "00028",
  "category": "monster"
,
  effects: [{ timing: 'onServed', optional: false, apply: (ctx) => { ctx.pendingTraffic(4); } }]
});
