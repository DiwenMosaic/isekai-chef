/**
 * 牌堆与光环工具函数（全部委托至零 DOM 对称内核 ChefGame.Engine）
 */
const createDeck = (stage) => Engine.buildIngredientDeck(state, stage);
const createRecipeDeck = () => Engine.buildRecipeDeck(state);
const createCustomerDeck = (stage = 3) => Engine.buildCustomerDeck(state, stage);
const createCookware = (prefix = 'p', codes) => Engine.createCookware(prefix, codes);
const drawFor = (side, n) => Engine.drawCards(state, side === 'enemy' ? 1 : 0, n);
const refillHall = () => Engine.refillHall(state);
const hasVagabond = () => state.shared.hall.some(c => c.isVagabond);
const isHallHalvedForPlayer = () => !state.isEnemyActing && state.players[0].hallHalved;
const isInHall = (c) => Engine.isInHall(state, c);
const effTraffic = (c) => Engine.getEffectiveTraffic(state, c, state.isEnemyActing ? 1 : 0);
const remReqOf = (c) => Engine.remReqOf(c);
const recalcTraffic = () => Engine.recalcTraffic(state);
const resetPartialFeeding = () => Engine.resetPartialFeeding(state);

function renderSatietyDots(c) {
  const eaten = c.eaten || 0;
  const max = c.satiety || 2;
  const isFull = eaten >= max;
  let dots = '';
  for (let i = 0; i < max; i++) {
    const cls = i < eaten ? (isFull ? 'sat-dot filled full' : 'sat-dot filled') : 'sat-dot';
    dots += `<span class="${cls}"></span>`;
  }
  return `<span class="sat-dots">${dots}</span>`;
}
