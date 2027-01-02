/**
 * 卡牌代号：00049
 * 卡牌名称：🥗 圣果拼盘
 * 分类：菜肴卡（菜谱卡组，同名携带上限 2 张）
 */
window.ChefGame.registerCard({
  code: '00049',
  id: 'dish_holy_fruit',
  category: 'recipe',
  kind: 'recipe',
  isRecipeCard: true,
  name: '圣果拼盘',
  icon: '🥗',
  req: '至少 2 张水果',
  bonus: '美味 +2，抽 1 牌并 +1 精力',
  effect: '美味值+2；上菜后抽 1 张牌并获得 1 精力。',
  bonusDelic: 2,
  maxCopies: 2,
  match: (ings) => ings.filter(i => (i.tags || []).includes('水果')).length >= 2,
  effects: [
    {
      timing: 'onServed',
      optional: false,
      apply: (ctx) => {
        ctx.draw(ctx.seat, 1);
        ctx.gainStamina(ctx.seat, 1);
      }
    }
  ]
});
