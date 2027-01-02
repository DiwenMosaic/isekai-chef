/**
 * 卡牌代号：00027
 * 卡牌名称：🦌 星穹独角鹿
 * 分类：野生动物 Lv.3
 * 数值：美味 10+6 | 费用/条件：Lv.3 ATK3/HP4
 * 效果：上菜后弃掉大厅所有**流浪汉**，客流量+6。
 */
window.ChefGame.registerCard({
  "id": "m_stag",
  "name": "星穹独角鹿",
  "icon": "🦌",
  "level": 3,
  "atk": 3,
  "hp": 4,
  "flavor": "鲜",
  "tags": [
    "圣兽",
    "传说"
  ],
  "baseVal": 10,
  "cookBonus": 6,
  "trafficBonusOnServe": 6,
  "purgeHall": true,
  "effect": "上菜后弃掉大厅所有**流浪汉**，客流量+6。",
  "code": "00027",
  "category": "monster"
,
  effects: [{ timing: 'onServed', optional: false, apply: (ctx) => { ctx.purgeHallVagabonds(); ctx.pendingTraffic(6); } }]
});
