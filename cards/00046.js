/**
 * 卡牌代号：00046
 * 卡牌名称：🍄 菌菇鸡汤
 * 分类：菜肴卡（菜谱卡组，同名携带上限 2 张）
 */
window.ChefGame.registerCard({
  code: '00046',
  id: 'dish_mushroom_chicken',
  category: 'recipe',
  kind: 'recipe',
  isRecipeCard: true,
  name: '菌菇鸡汤',
  icon: '🍄',
  req: '雉科 + 真菌',
  bonus: '美味 +1，上菜后大厅全员客流 +5',
  effect: '美味值+1；上菜后大厅所有顾客客流量+5。',
  bonusDelic: 1,
  maxCopies: 2,
  match: (ings) => ings.some(i => (i.tags || []).includes('雉科')) && ings.some(i => (i.tags || []).includes('真菌')),
  effects: [
    {
      timing: 'onServed',
      optional: false,
      apply: (ctx) => { ctx.pendingHallBuff(5); }
    }
  ]
});
