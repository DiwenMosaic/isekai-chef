/**
 * 卡牌代号：00052
 * 卡牌名称：🔥 矮人烤架
 * 分类：厨具卡（初始厨具）
 * 数值：烹饪费用 1 精力 | 容量 1 | 烹饪加成 +2
 * 效果：休息并支付 2 精力：从弃牌堆召回 1 张食材并直接烹饪。
 */
window.ChefGame.registerCard({
  code: '00052',
  id: 'grill',
  name: '矮人烤架',
  icon: '🔥',
  category: 'cookware',
  kind: 'cookware',
  cost: 1,
  cap: 1,
  cookBonus: 2,
  skillCost: 2,
  skillDesc: '休息并支付 2 精力：从弃牌堆召回 1 张食材并直接烹饪',
  effect: '休息并支付 2 精力：从弃牌堆召回 1 张食材并直接烹饪。',
  starter: true,
  price: 60,
  canUseSkill: (ctx) => ctx.player.discard.some(c => c.kind === 'ingredient'),
  effects: [
    {
      timing: 'cookwareSkill',
      optional: false,
      apply: async (ctx) => { await ctx.recallDiscardIngredientAndCook(ctx.cookware); }
    }
  ]
});
