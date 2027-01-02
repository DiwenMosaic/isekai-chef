/**
 * 卡牌代号：00015
 * 卡牌名称：🧺 林地采摘
 * 分类：能力卡
 * 数值：能力卡 | 费用/条件：1精力
 * 效果：展示牌组顶5张牌，选择1张**植物**食材加入手牌。
 */
window.ChefGame.registerCard({
  "id": "forage_fruit",
  "name": "林地采摘",
  "icon": "🧺",
  "kind": "ability",
  "cost": 1,
  "copyCount": 2,
  "effect": "展示牌组顶5张牌，选择1张**植物**食材加入手牌。",
  "code": "00015",
  "category": "ability"
,
  effects: [
    {
      timing: 'onPlay',
      optional: false,
      apply: async (ctx) => { await ctx.searchDeckTopPick(ctx.seat, 5, c => c.kind === 'ingredient' && (c.tags || []).includes('植物'), '林地采摘 · 选 1 张植物入手', 1); }
    }
  ]
});
