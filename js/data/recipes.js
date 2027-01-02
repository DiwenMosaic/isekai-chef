/**
 * 菜谱卡组兼容别名：真实菜肴卡已独立迁移至 cards/00046.js ~ cards/00049.js，
 * 与普通卡牌完全同一套注册机制。
 * 注意：本文件先于 cards/*.js 加载，因此这里必须用 getter 延迟求值，不能在加载时过滤。
 */
Object.defineProperty(window.ChefGame, 'RECIPES', {
  configurable: true,
  enumerable: true,
  get() {
    return window.ChefGame.cardList.filter(c => c.category === 'recipe');
  }
});
