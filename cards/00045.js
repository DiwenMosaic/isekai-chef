/**
 * 卡牌代号：00045
 * 卡牌名称：🏚️ 流浪汉
 * 分类：特殊顾客
 * 数值：客流+0 | 费用/条件：要求美味2 / 饱腹2
 * 效果：只要这名顾客在大厅，大厅的所有顾客的客流量减半（向上取整）。**休息**：获得1精力。
 */
window.ChefGame.registerCard({
  "id": "c_vagabond",
  "name": "流浪汉",
  "icon": "🏚️",
  "traffic": 0,
  "satiety": 2,
  "req": 2,
  "gold": 0,
  "isVagabond": true,
  "effect": "只要这名顾客在大厅，大厅的所有顾客的客流量减半（向上取整）。**休息**：获得1精力。",
  "flavorText": "衣衫褴褛地坐在门口，吓跑了不少讲究的客人。",
  "code": "00045",
  "category": "vagabond"
,
  effects: [
    {
      timing: 'onAura',
      optional: false,
      apply: (ctx) => { if (ctx.inHall) ctx.halve(); }
    }
  ]
});
