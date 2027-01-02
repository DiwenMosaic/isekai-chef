/**
 * 全局状态桥接层：
 * state.players[0] / state.players[1] 与 state.shared 是唯一真实数据源（由 ChefGame.Engine 管理）。
 * 扁平属性（hand/stamina/enemyHand/enemyStamina/hall 等）仅作为 getter/setter 视图，杜绝双份状态漂移。
 */
const { INGREDIENT_TEMPLATES, ABILITY_TEMPLATES, MONSTER_POOLS, CUSTOMER_POOL, VAGABOND_CARD, RECIPE_POOL } = window.ChefGame.buildCardPools();
const ENEMIES = window.ChefGame.ENEMIES;
const RECIPES = RECIPE_POOL;
const TUTORIAL_STEPS = window.ChefGame.TUTORIAL_STEPS;
const COACH_STEPS = window.ChefGame.COACH_STEPS;
const Engine = window.ChefGame.Engine;

let uidCounter = 1;
const nextUid = (p = 'u') => `${p}_${uidCounter++}`;
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const state = Engine.createGameState({ stage: 1, winGoal: 15, heroes: [null, ENEMIES[0]] });

// 纯 UI / 教学临时状态（不进入服务端游戏内核）
Object.assign(state, {
  screen: 'home',
  enemy: ENEMIES[0],
  isEnemyActing: false,
  skipEnemyAnim: false,
  isScriptedTut: false,
  isHuntTut: false,
  huntCoachIdx: 0,
  tutPhase: 0,
  coachIdx: 0,
  selectedHandIds: [],
  selectedCustomerId: null,
  selectedCustomerZone: null,
  detailStripHtml: '',
  activeMidTab: 'kitchen',
  tutorialActive: false,
  tutorialStep: 0,
  enemyLastAction: '等待开局…'
});

// 将原有扁平访问路径透明映射到对称双座位 state.players[0|1] / state.shared
function alias(obj, key, getter, setter) {
  Object.defineProperty(obj, key, { enumerable: false, configurable: true, get: getter, set: setter });
}
alias(state, 'stage', () => state.shared.stage, v => { state.shared.stage = v; });
alias(state, 'winGoal', () => state.shared.winGoal, v => { state.shared.winGoal = v; });
alias(state, 'turn', () => state.shared.turn, v => { state.shared.turn = v; });
alias(state, 'gameOver', () => state.shared.gameOver, v => { state.shared.gameOver = v; });
alias(state, 'huntingUnlocked', () => state.shared.huntingUnlocked, v => { state.shared.huntingUnlocked = v; });
alias(state, 'customerDeck', () => state.shared.customerDeck, v => { state.shared.customerDeck = v; });
alias(state, 'hall', () => state.shared.hall, v => { state.shared.hall = v; });
alias(state, 'logs', () => state.shared.logs, v => { state.shared.logs = v; });

// 座位 0（本地玩家）
['traffic:playerTraffic', 'bonusTraffic:bonusTraffic', 'stamina:stamina', 'gold:gold',
  'deck:deck', 'discard:discard', 'hand:hand', 'recipeDeck:recipeDeck',
  'ownedCustomers:ownedCustomers', 'reservedCustomers:reservedCustomers',
  'cookware:cookware', 'hallHalved:playerHallHalved',
  'inHunting:inHunting', 'huntLevel:huntLevel', 'huntChoices:huntChoices', 'activeHuntMonster:activeHuntMonster'
].forEach(pair => {
  const [prop, flat] = pair.split(':');
  alias(state, flat, () => state.players[0][prop], v => { state.players[0][prop] = v; });
});

// 座位 1（机器人 / 未来对手玩家）
['traffic:enemyTraffic', 'bonusTraffic:enemyBonusTraffic', 'stamina:enemyStamina', 'gold:enemyGold',
  'deck:enemyDeck', 'discard:enemyDiscard', 'hand:enemyHand', 'recipeDeck:enemyRecipeDeck',
  'ownedCustomers:enemyOwnedCustomers', 'reservedCustomers:enemyReservedCustomers',
  'cookware:enemyCookware', 'skillCooldown:enemySkillCooldown'
].forEach(pair => {
  const [prop, flat] = pair.split(':');
  alias(state, flat, () => state.players[1][prop], v => { state.players[1][prop] = v; });
});

function fmtText(s) {
  return (s || '').replace(/\*\*([^*]+)\*\*/g, '<strong class="text-amber-300">$1</strong>');
}
function fmtFlavor(s) {
  return s ? `<div class="italic text-[11px] text-slate-300/80 mt-1.5 leading-snug border-t border-white/10 pt-1">${s}</div>` : '';
}
function addLog(msg, type = 'info') {
  state.shared.logs.unshift({ msg, type, turn: state.shared.turn });
  if (state.shared.logs.length > 80) state.shared.logs.pop();
}

function showToast(msg, tone = 'amber') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const colors = {
    amber: 'bg-amber-950/95 border-amber-400/60 text-amber-100',
    emerald: 'bg-emerald-950/95 border-emerald-400/60 text-emerald-100',
    rose: 'bg-rose-950/95 border-rose-400/60 text-rose-100',
    purple: 'bg-purple-950/95 border-purple-400/60 text-purple-100'
  };
  const el = document.createElement('div');
  el.className = `toast-anim px-3 py-2 rounded-xl border text-[11px] font-semibold shadow-xl ${colors[tone] || colors.amber}`;
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
