/**
 * 卡牌代号：00014
 * 卡牌名称：🪕 吟游招徕
 * 分类：能力卡
 * 数值：能力卡 | 费用/条件：1精力
 * 效果：从顾客牌堆随机展示3名顾客，选择1名加入大厅。
 */
window.ChefGame.registerCard({
  "id": "bard_call",
  "name": "吟游招徕",
  "icon": "🪕",
  "kind": "ability",
  "cost": 1,
  "copyCount": 2,
  "effect": "从顾客牌堆随机展示3名顾客，选择1名加入大厅。",
  "code": "00014",
  "category": "ability"
,
  effects: [
    {
      timing: 'onPlay',
      optional: false,
      apply: async (ctx) => { await ctx.discoverCustomers(ctx.seat, 3, '吟游招徕 · 选 1 位进大厅'); }
    }
  ]
});
