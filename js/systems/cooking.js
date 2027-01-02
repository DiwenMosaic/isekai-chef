/**
 * 烹饪评分与菜谱卡组匹配（全部委托至零 DOM 对称内核 ChefGame.Engine）
 */
const evaluateCookGroup = (ingredients, cw, seat = 0) => Engine.evaluateCookGroup(state, seat, ingredients, cw);
const getMatchingRecipes = (ingredients, recipeDeck) => {
  // 支持传入指定 recipeDeck（如敌人菜谱卡组）或按当前座位查询
  const seat = recipeDeck === state.players[1].recipeDeck ? 1 : 0;
  return Engine.getMatchingRecipes(state, seat, ingredients);
};
const getActivatableRecipeOptions = (side = 'player') => Engine.getActivatableRecipeOptions(state, side === 'enemy' ? 1 : 0);
const applyRecipeToDish = (dish, recipe) => Engine.applyRecipeCardToDish(dish, recipe);
