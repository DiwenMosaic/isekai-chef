/**
 * 卡牌代号：00047
 * 卡牌名称：🥘 月光葱爆肉
 * 分类：菜肴卡（菜谱卡组，同名携带上限 2 张）
 */
window.ChefGame.registerCard({
  code: '00047',
  id: 'dish_moon_scallion_meat',
  category: 'recipe',
  kind: 'recipe',
  isRecipeCard: true,
  name: '月光葱爆肉',
  icon: '🥘',
  req: '动物 + 石蒜科 / 姜科',
  bonus: '美味 +2',
  effect: '美味值+2。',
  bonusDelic: 2,
  maxCopies: 2,
  match: (ings) =>
    ings.some(i => (i.tags || []).includes('动物') || (i.tags || []).includes('圣兽')) &&
    ings.some(i => (i.tags || []).includes('石蒜科') || (i.tags || []).includes('姜科')),
  effects: []
});
