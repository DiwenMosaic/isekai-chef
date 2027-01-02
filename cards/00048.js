/**
 * 卡牌代号：00048
 * 卡牌名称：🍖 龙炎烤肉
 * 分类：菜肴卡（菜谱卡组，同名携带上限 2 张）
 */
window.ChefGame.registerCard({
  code: '00048',
  id: 'dish_dragon_roast',
  category: 'recipe',
  kind: 'recipe',
  isRecipeCard: true,
  name: '龙炎烤肉',
  icon: '🍖',
  req: '动物 / 龙族 + 辣味',
  bonus: '美味 +4，上菜后额外客流 +3',
  effect: '美味值+4；上菜后额外获得 3 客流量。',
  bonusDelic: 4,
  maxCopies: 2,
  match: (ings) =>
    ings.some(i => (i.tags || []).includes('动物') || (i.tags || []).includes('圣兽') || (i.tags || []).includes('龙族')) &&
    ings.some(i => i.flavor === '辣'),
  effects: [
    {
      timing: 'onServed',
      optional: false,
      apply: (ctx) => { ctx.pendingTraffic(3); }
    }
  ]
});
