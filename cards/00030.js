/**
 * 卡牌代号：00030
 * 卡牌名称：🌿 行脚药草商
 * 分类：顾客
 * 数值：客流+5 | 费用/条件：要求美味4 / 饱腹2
 * 效果：**休息**：从牌组随机将1张**植物**食材加入手牌。
 */
window.ChefGame.registerCard({
  "id": "c_herbalist",
  "name": "行脚药草商",
  "icon": "🌿",
  "traffic": 5,
  "satiety": 2,
  "req": 4,
  "gold": 12,
  "restSkill": {
    "id": "drawPlant",
    "label": "休息：检索1张植物",
    "desc": "从牌组随机将1张植物食材加入手牌。"
  },
  "effect": "**休息**：从牌组随机将1张**植物**食材加入手牌。",
  "flavorText": "背篓里总装着稀奇古怪的香料。",
  "code": "00030",
  "category": "customer"
,
  effects: [
    {
      timing: 'onRest',
      optional: false,
      apply: (ctx) => { ctx.searchDeckRandom(ctx.seat, c => c.kind === 'ingredient' && (c.tags || []).includes('植物'), 1); }
    }
  ]
});
