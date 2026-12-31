/**
 * 全局状态、工具函数与文本格式化（**关键词** 高亮 / 斜体风味）
 */
const { INGREDIENT_TEMPLATES, ABILITY_TEMPLATES, MONSTER_POOLS, CUSTOMER_POOL, VAGABOND_CARD } = window.ChefGame.buildCardPools();
const ENEMIES = window.ChefGame.ENEMIES;
const RECIPES = window.ChefGame.RECIPES;
const TUTORIAL_STEPS = window.ChefGame.TUTORIAL_STEPS;
const COACH_STEPS = window.ChefGame.COACH_STEPS;

// ==================== STATE ====================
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

const state = {
  screen: 'home', stage: 1, winGoal: 40, enemy: ENEMIES[0], turn: 1, gameOver: false, isEnemyActing: false, skipEnemyAnim: false, isScriptedTut: false, isHuntTut: false, huntCoachIdx: 0, tutPhase: 0, coachIdx: 0,
  playerTraffic: 0, bonusTraffic: 0, stamina: 0, gold: 0,
  deck: [], discard: [], hand: [],
  ownedCustomers: [], reservedCustomers: [], cookware: [],
  // Enemy mirrors player rules completely!
  enemyTraffic: 0, enemyBonusTraffic: 0, enemyStamina: 0, enemyGold: 0,
  enemyDeck: [], enemyDiscard: [], enemyHand: [],
  enemyOwnedCustomers: [], enemyReservedCustomers: [], enemyCookware: [],
  enemySkillCooldown: 0,
  playerHallHalved: false,
  // Shared Hall
  customerDeck: [], hall: [],
  // UI
  selectedHandIds: [], selectedCustomerId: null, selectedCustomerZone: null,
  detailStripHtml: '',
  activeMidTab: 'kitchen', // 'kitchen' | 'hunting' | 'owned' | 'reserved'
  // Hunting
  huntingUnlocked: false, inHunting: false, huntLevel: 1,
  huntChoices: [], activeHuntMonster: null,
  tutorialActive: false, tutorialStep: 0,
  enemyLastAction: '等待开局…',
  logs: []
};


function fmtText(s) {
  return (s || '').replace(/\*\*([^*]+)\*\*/g, '<strong class="text-amber-300">$1</strong>');
}
function fmtFlavor(s) {
  return s ? `<div class="italic text-[11px] text-slate-300/80 mt-1.5 leading-snug border-t border-white/10 pt-1">${s}</div>` : '';
}
function addLog(msg, type = 'info') {
  state.logs.unshift({ msg, type, turn: state.turn });
  if (state.logs.length > 60) state.logs.pop();
}

function showToast(msg, tone = 'amber') {
  const root = document.getElementById('toast-root');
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

