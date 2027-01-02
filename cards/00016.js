/**
 * 卡牌代号：00016
 * 卡牌名称：📦 商会补货
 * 分类：能力卡
 * 数值：能力卡 | 费用/条件：3精力
 * 效果：抽2张牌。
 */
window.ChefGame.registerCard({
  "id": "guild_supply",
  "name": "商会补货",
  "icon": "📦",
  "kind": "ability",
  "cost": 3,
  "copyCount": 2,
  "effect": "抽2张牌。",
  "code": "00016",
  "category": "ability"
,
  effects: [
    {
      timing: 'onPlay',
      optional: false,
      apply: (ctx) => { ctx.draw(ctx.seat, 2); }
    }
  ]
});
