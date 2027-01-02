/**
 * 卡牌代号：00013
 * 卡牌名称：✨ 冥想沉淀
 * 分类：能力卡
 * 数值：能力卡 | 费用/条件：0精力
 * 效果：获得2精力。
 */
window.ChefGame.registerCard({
  "id": "meditate",
  "name": "冥想沉淀",
  "icon": "✨",
  "kind": "ability",
  "cost": 0,
  "copyCount": 2,
  "effect": "获得2精力。",
  "code": "00013",
  "category": "ability"
,
  effects: [
    {
      timing: 'onPlay',
      optional: false,
      apply: (ctx) => { ctx.gainStamina(ctx.seat, 2); }
    }
  ]
});
