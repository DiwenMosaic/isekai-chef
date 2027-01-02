/**
 * 卡牌注册表（支持单文件自包含：数据 + art 图片路径 + effects 固定时点钩子）
 * 所有 cards/XXXXX.js 调用 window.ChefGame.registerCard() 注册自身。
 * 兼容 Node.js 无 DOM 环境（方便未来权威 PVP 服务器直接加载同一套卡牌）。
 */
(function (root) {
  // 兼容 Node.js 权威裁判：卡牌/数据文件统一使用 window.ChefGame，
  // 在没有 window 的环境里把它指向 globalThis，就能与浏览器加载同一份卡牌。
  if (typeof root.window === 'undefined') root.window = root;
  const ChefGame = root.window.ChefGame = root.window.ChefGame || {};
  ChefGame.cardMap = ChefGame.cardMap || {};
  ChefGame.cardList = ChefGame.cardList || [];

  ChefGame.registerCard = function (card) {
    if (!card || !card.code) return;
    // 允许热重注册同一代号，避免重复
    const existingIdx = ChefGame.cardList.findIndex(c => c.code === card.code);
    ChefGame.cardMap[card.code] = card;
    if (existingIdx >= 0) ChefGame.cardList[existingIdx] = card;
    else ChefGame.cardList.push(card);
  };

  ChefGame.buildCardPools = function () {
    const all = ChefGame.cardList;
    const INGREDIENT_TEMPLATES = all.filter(c => c.category === 'ingredient');
    const ABILITY_TEMPLATES = all.filter(c => c.category === 'ability');
    const MONSTER_POOLS = {
      1: all.filter(c => c.category === 'monster' && c.level === 1),
      2: all.filter(c => c.category === 'monster' && c.level === 2),
      3: all.filter(c => c.category === 'monster' && c.level === 3)
    };
    const CUSTOMER_POOL = all.filter(c => c.category === 'customer');
    const VAGABOND_CARD = all.find(c => c.category === 'vagabond');
    const RECIPE_POOL = all.filter(c => c.category === 'recipe');
    const COOKWARE_POOL = all.filter(c => c.category === 'cookware');
    return { INGREDIENT_TEMPLATES, ABILITY_TEMPLATES, MONSTER_POOLS, CUSTOMER_POOL, VAGABOND_CARD, RECIPE_POOL, COOKWARE_POOL };
  };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
