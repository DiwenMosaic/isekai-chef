/**
 * 牌堆构建、抽牌、大厅补位、客流量与饱腹度计算
 */
function createDeck(stage) {
  const cards = [];
  INGREDIENT_TEMPLATES.forEach(t => {
    for (let i = 0; i < t.copyCount; i++) cards.push({ ...t, uid: nextUid('ing') });
  });
  ABILITY_TEMPLATES.forEach(t => {
    if (t.onlyStage2Plus && stage < 3) return;
    for (let i = 0; i < t.copyCount; i++) cards.push({ ...t, uid: nextUid('abi') });
  });
  return shuffle(cards);
}

function createCustomerDeck(stage = 3) {
  const deck = [];
  const huntingUnlocked = stage >= 3;
  CUSTOMER_POOL.forEach(c => {
    // 依赖狩猎的顾客在第 1、2 关（狩猎未解锁）不会出现
    if (c.requiresHunting && !huntingUnlocked) return;
    const copies = c.traffic <= 11 ? 2 : 1;
    for (let i = 0; i < copies; i++) deck.push({ ...c, uid: nextUid('cus'), rested: false, eaten: 0, fedDelic: 0 });
  });
  deck.push({ ...VAGABOND_CARD, uid: nextUid('cus'), rested: false, eaten: 0, fedDelic: 0 });
  return shuffle(deck);
}

function createCookware(prefix = 'p') {
  return [
    { uid: `${prefix}_wok`, id: 'wok', name: '黑铁炒锅', icon: '🍳', cost: 2, cap: 3, cookBonus: 1, skillDesc: '休息：拉一个新的顾客进大厅', rested: false, frozen: 0, staged: [], dish: null },
    { uid: `${prefix}_pot`, id: 'claypot', name: '秘银砂锅', icon: '🍲', cost: 2, cap: 2, cookBonus: 0, skillDesc: '特性：菜肴上菜后抽 1 张牌', rested: false, frozen: 0, staged: [], dish: null },
    { uid: `${prefix}_grl`, id: 'grill', name: '矮人烤架', icon: '🔥', cost: 1, cap: 1, cookBonus: 2, skillDesc: '休息并支付2精力：从弃牌堆召回1张食材并直接烹饪。', rested: false, frozen: 0, staged: [], dish: null }
  ];
}

function drawFor(side, n) {
  const deck = side === 'player' ? state.deck : state.enemyDeck;
  const discard = side === 'player' ? state.discard : state.enemyDiscard;
  const hand = side === 'player' ? state.hand : state.enemyHand;
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    if (deck.length === 0) {
      if (discard.length === 0) break;
      const reshuffled = shuffle(discard);
      deck.push(...reshuffled);
      discard.length = 0;
    }
    const c = deck.pop();
    if (c) { hand.push(c); drawn++; }
  }
  return drawn;
}

function refillHall() {
  while (state.hall.length < 6 && state.customerDeck.length > 0) {
    state.hall.push(state.customerDeck.pop());
  }
}

const hasVagabond = () => state.hall.some(c => c.isVagabond);
const isHallHalvedForPlayer = () => !state.isEnemyActing && state.playerHallHalved;
const isInHall = (c) => !!c && state.hall.some(hc => hc.uid === c.uid);
const effTraffic = (c) => {
  if (!c || c.isVagabond) return 0;
  if (hasVagabond()) return Math.ceil(c.traffic / 2);
  if (isHallHalvedForPlayer() && isInHall(c)) return Math.ceil(c.traffic / 2);
  return c.traffic;
};
const remReqOf = (c) => Math.max(0, (c.req || 0) - (c.fedDelic || 0));

function recalcTraffic() {
  state.playerTraffic = state.ownedCustomers.reduce((s, c) => s + (c.traffic || 0), 0) + (state.bonusTraffic || 0);
  state.enemyTraffic = state.enemyOwnedCustomers.reduce((s, c) => s + (c.traffic || 0), 0) + (state.enemyBonusTraffic || 0);
}


function resetPartialFeeding() {
  let cleared = 0;
  const wipe = (c) => {
    if ((c.eaten || 0) > 0 || (c.fedDelic || 0) > 0) {
      c.eaten = 0; c.fedDelic = 0;
      c.pendingTraffic = 0; c.pendingGold = 0; c.pendingDoubleGold = false; c.pendingHallBuff = 0;
      cleared++;
    }
  };
  state.hall.forEach(wipe);
  state.reservedCustomers.forEach(wipe);
  state.enemyReservedCustomers.forEach(wipe);
  if (cleared > 0) addLog(`回合结束：${cleared} 位未满足顾客的饱腹与美味进度已清零。`);
}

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

