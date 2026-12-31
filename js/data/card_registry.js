/**
 * 卡牌注册表：所有 cards/XXXXX.js 会调用 window.ChefGame.registerCard() 注册自身
 */
window.ChefGame = window.ChefGame || {};
window.ChefGame.cardMap = {};
window.ChefGame.cardList = [];

window.ChefGame.registerCard = function (card) {
  if (!card || !card.code) return;
  window.ChefGame.cardMap[card.code] = card;
  window.ChefGame.cardList.push(card);
};

// 在全部 cards/*.js 加载完成后，汇总为原有运行时模板结构
window.ChefGame.buildCardPools = function () {
  const all = window.ChefGame.cardList;
  const INGREDIENT_TEMPLATES = all.filter(c => c.category === 'ingredient');
  const ABILITY_TEMPLATES = all.filter(c => c.category === 'ability');
  const MONSTER_POOLS = {
    1: all.filter(c => c.category === 'monster' && c.level === 1),
    2: all.filter(c => c.category === 'monster' && c.level === 2),
    3: all.filter(c => c.category === 'monster' && c.level === 3)
  };
  const CUSTOMER_POOL = all.filter(c => c.category === 'customer');
  const VAGABOND_CARD = all.find(c => c.category === 'vagabond');
  return { INGREDIENT_TEMPLATES, ABILITY_TEMPLATES, MONSTER_POOLS, CUSTOMER_POOL, VAGABOND_CARD };
};
