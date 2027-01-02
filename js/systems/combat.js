/**
 * 本地玩家 UI 动作适配器：
 * 所有操作与卡牌效果结算全部委托给 ChefGame.Engine.dispatch({ seat: 0, ... }, uiResolver)。
 * 这里不再硬编码任何具体卡牌 ID 或效果逻辑！
 */
const getSelectedHand = () => state.hand.filter(c => state.selectedHandIds.includes(c.uid));
const getSelectedCustomer = () => {
  if (!state.selectedCustomerId) return null;
  if (state.selectedCustomerZone === 'hall') return state.hall.find(c => c.uid === state.selectedCustomerId);
  if (state.selectedCustomerZone === 'reserved') return state.reservedCustomers.find(c => c.uid === state.selectedCustomerId);
  return null;
};

// 本地玩家解析器：将引擎事件转成音效/Toast，将可选选择请求转为弹窗 Promise
const uiResolver = {
  onEvent(ev) {
    if (!ev) return;
    if (ev.type === 'toast') showToast(ev.msg, ev.tone || 'amber');
    else if (ev.type === 'effect' && ev.seat === 0) showToast(`✨ ${ev.msg}`, 'amber');
    else if (ev.type === 'hunt_win' && ev.seat === 0) showToast(`🏆 ${ev.msg}`, 'emerald');
    else if (ev.type === 'hunt_hit' && ev.seat === 0) showToast(`⚔️ ${ev.msg}`, 'amber');
    else if (ev.type === 'discard_stamina' && ev.seat === 0) showToast(ev.msg, 'amber');
    else if (ev.type === 'served_poison') showToast(ev.msg, 'purple');
    else if (ev.type === 'served_satisfied' && ev.seat === 0) showToast(`🎉 ${ev.msg}`, 'emerald');
    else if (ev.type === 'served_partial' && ev.seat === 0) showToast(ev.msg, 'amber');
    else if (ev.type === 'cooked' && ev.seat === 0) showToast(ev.msg, ev.dish && ev.dish.isPoison ? 'purple' : 'emerald');
    else if (ev.type === 'recipe_cooked' && ev.seat === 0) showToast(`✨ ${ev.msg}`, 'emerald');
    else if (ev.type === 'hall_refreshed' && ev.seat === 0) showToast(`🔄 ${ev.msg}`, 'amber');
    else if (ev.type === 'reserved' && ev.seat === 0) showToast(ev.msg, 'amber');
    else if (ev.type === 'customer_rested' && ev.seat === 0) showToast(`✨ ${ev.msg}`, 'emerald');
    else if (ev.type === 'cookware_skill' && ev.seat === 0) showToast(`🔥 ${ev.msg}`, 'emerald');
    else if (ev.type === 'unstaged' && ev.seat === 0) showToast(ev.msg, 'amber');
    else if (ev.type === 'hunt_exit' && ev.seat === 0) showToast(ev.msg, 'rose');
  },
  choose(seat, req) {
    if (seat !== 0) return Promise.resolve(req.options ? req.options[0] : null);
    return new Promise(resolve => {
      if (req.kind === 'customer') {
        openCustomerPickerModal(req.title || '请选择 1 位顾客', req.options || [], (picked) => resolve(picked));
      } else {
        openCardPickerModal(req.title || '请选择 1 张卡牌', req.options || [], (picked) => resolve(picked));
      }
    });
  },
  confirm(seat, req) {
    if (seat !== 0) return Promise.resolve(true);
    // 可选效果由玩家拍板；强制效果不会被询问（optional: false 直接在引擎中结算）
    return openConfirmModal(req && req.title, req && req.desc);
  }
};

function showCustomerDetail(c) {
  if (!c) { state.detailStripHtml = ''; return; }
  const eff = effTraffic(c);
  const rem = remReqOf(c);
  state.detailStripHtml = `<strong class="text-amber-200">${c.icon} ${c.name}</strong> · 客流 <strong class="text-emerald-300">${eff}</strong> · 要求 <strong class="text-amber-300">${rem}/${c.req}</strong> · 饱腹 <strong>${c.eaten || 0}/${c.satiety}</strong> · 💰${(c.gold ?? 0)}<div class="text-amber-50/90 mt-0.5">${fmtText(c.effect || '无。')}</div>${fmtFlavor(c.flavorText)}`;
}

function showCardDetail(c) {
  if (!c) { state.detailStripHtml = ''; return; }
  if (c.kind === 'ability') {
    state.detailStripHtml = `<strong class="text-sky-300">${c.icon} ${c.name}</strong> · ${c.cost}精力<br/><span class="text-amber-100/85">${fmtText(c.effect || '无。')}</span>`;
  } else {
    const costLabel = c.costType === 'discard' ? '弃1手牌' : `消耗 ${c.cost || 0}⚡`;
    state.detailStripHtml = `<strong class="text-amber-200">${c.icon} ${c.name}</strong> · ${c.flavor} · ${costLabel} · 美味 ${c.baseVal}+${c.cookBonus}<div class="text-amber-50/90 mt-0.5">${fmtText(c.effect || '无。')}</div>${fmtFlavor(c.flavorText)}`;
  }
}

async function discardSelectedForStamina() {
  const card = getSelectedHand().find(c => c.kind === 'ingredient');
  if (!card) return false;
  const res = await Engine.dispatch(state, { seat: 0, type: 'DISCARD_FOR_STAMINA', cardUid: card.uid }, uiResolver);
  if (!res.ok) { showToast(res.message, 'rose'); return false; }
  state.selectedHandIds = [];
  state.detailStripHtml = '';
  SFX.coin();
  if (state.isScriptedTut && state.tutorialActive) {
    if (state.coachIdx === 6 || state.coachIdx === 7) state.coachIdx = 8;
    else if (state.coachIdx === 13 || state.coachIdx === 14) state.coachIdx = 15;
  }
  render();
  return true;
}

async function stageSelectedToCookware(cwId) {
  const card = getSelectedHand().find(c => c.kind === 'ingredient');
  if (!card) { showToast('请先选中手牌食材！', 'rose'); return false; }
  const res = await Engine.dispatch(state, { seat: 0, type: 'STAGE_INGREDIENT', cardUid: card.uid, cwId }, uiResolver);
  if (!res.ok) { showToast(res.message, 'rose'); return false; }
  state.selectedHandIds = [];
  state.detailStripHtml = '';
  SFX.click();
  showToast(`已投入 ${res.cw.name}`, 'amber');
  if (state.isScriptedTut && state.tutorialActive) {
    if (state.coachIdx === 9 && cwId === 'wok' && card.uid === 'tut_p_chk') state.coachIdx = 10;
    else if (state.coachIdx === 11 && cwId === 'wok' && card.uid === 'tut_p_sc') state.coachIdx = 12;
  }
  render();
  return true;
}

async function cookInCookware(cwId) {
  const res = await Engine.dispatch(state, { seat: 0, type: 'COOK', cwId }, uiResolver);
  if (!res.ok) { showToast(res.message, 'rose'); return false; }
  SFX.cook();
  if (state.isScriptedTut && state.tutorialActive && state.coachIdx === 12) {
    const hasMatch = Engine.getMatchingRecipes(state, 0, res.dish.ingredients).length > 0;
    if (!hasMatch) state.coachIdx = 13;
  }
  render();
  return true;
}

async function cookWithRecipe(cwId, recipeId) {
  const res = await Engine.dispatch(state, { seat: 0, type: 'COOK_WITH_RECIPE', cwId, recipeId }, uiResolver);
  if (!res.ok) { showToast(res.message, 'rose'); return false; }
  SFX.cook();
  if (window.spawnFloatText) {
    const cwEl = document.querySelector(`[data-cw-id="${cwId}"]`);
    if (cwEl) spawnFloatText(cwEl, `《${res.recipe.name}》!`, 'emerald');
  }
  if (state.isScriptedTut && state.tutorialActive && state.coachIdx === 12) {
    state.coachIdx = 13;
  }
  render();
  return true;
}

async function returnStaged(cwId) {
  if (state.isScriptedTut && state.tutorialActive && state.coachIdx >= 9 && state.coachIdx <= 12) {
    showToast('教学期间请先完成烹饪步骤。', 'amber');
    return false;
  }
  const res = await Engine.dispatch(state, { seat: 0, type: 'UNSTAGE_COOKWARE', cwId }, uiResolver);
  if (!res.ok) { showToast(res.message, 'rose'); return false; }
  SFX.click();
  render();
  return true;
}

async function useCookwareSkill(cwId) {
  if (state.isScriptedTut && state.tutorialActive) {
    showToast('教学期间请先跟随金色引导操作。', 'amber');
    return false;
  }
  closeModal();
  const res = await Engine.dispatch(state, { seat: 0, type: 'USE_COOKWARE_SKILL', cwId }, uiResolver);
  if (!res.ok) { if (res.message && res.message !== '已取消选择') showToast(res.message, 'rose'); return false; }
  if (cwId === 'grill') SFX.cook();
  else SFX.coin();
  render();
  return true;
}

async function restOwnedCustomer(cusUid, useSkill = false) {
  if (useSkill && state.isScriptedTut && state.tutorialActive && state.coachIdx === 5) {
    showToast('教学期间请先点击休息获得 1 精力。', 'amber');
    return false;
  }
  const res = await Engine.dispatch(state, { seat: 0, type: 'REST_CUSTOMER', cusUid, useSkill }, uiResolver);
  if (!res.ok) { showToast(res.message, 'rose'); return false; }
  if (useSkill) SFX.serve();
  else SFX.coin();
  if (state.isScriptedTut && state.tutorialActive && state.coachIdx === 5) state.coachIdx = 6;
  render();
  return true;
}

async function serveToSelected(dishCwId = null) {
  const target = getSelectedCustomer();
  if (!target) { showToast('请先选中 1 位顾客！', 'rose'); return false; }
  const action = { seat: 0, type: 'SERVE', targetUid: target.uid, zone: state.selectedCustomerZone };
  if (dishCwId) {
    action.cwId = dishCwId;
  } else {
    const rawIng = getSelectedHand().find(c => c.kind === 'ingredient');
    const ready = state.cookware.find(x => x.dish);
    if (rawIng) action.cardUid = rawIng.uid;
    else if (ready) action.cwId = ready.id;
    else { showToast('请先选菜肴或食材！', 'rose'); return false; }
  }

  const res = await Engine.dispatch(state, action, uiResolver);
  if (!res.ok) { showToast(res.message, 'rose'); return false; }

  state.selectedHandIds = [];
  if (res.poisoned) {
    state.selectedCustomerId = null; state.selectedCustomerZone = null; state.detailStripHtml = '';
    SFX.poison();
    render();
    return true;
  }
  if (!res.satisfied) {
    SFX.cook();
    if (state.isScriptedTut && state.tutorialActive && state.coachIdx === 1) state.coachIdx = 2;
    render();
    return true;
  }

  state.selectedCustomerId = null; state.selectedCustomerZone = null; state.detailStripHtml = '';
  SFX.serve();

  // 第 1 关教学剧情衔接
  if (state.isScriptedTut && state.tutPhase === 0 && res.target && res.target.id === 'c_traveler') {
    state.tutPhase = 1;
    state.tutorialStep = 1;
    state.isEnemyActing = true;
    render();
    await runBarukTurn1Script();
    return true;
  }
  if ((res.target && res.target.uid === 'tut_c_lady') || (state.isScriptedTut && state.players[0].traffic >= state.winGoal)) {
    state.isScriptedTut = false;
    state.tutorialActive = false;
    updateCoach();
  }
  if (checkWinLoss()) { render(); return true; }
  render();
  return true;
}

async function refreshHallPaid() {
  if (state.isEnemyActing || state.gameOver) return false;
  const res = await Engine.dispatch(state, { seat: 0, type: 'REFRESH_HALL' }, uiResolver);
  if (!res.ok) { showToast(res.message, 'rose'); return false; }
  state.selectedCustomerId = null; state.selectedCustomerZone = null; state.detailStripHtml = '';
  SFX.coin();
  render();
  return true;
}

async function reserveSelected() {
  if (state.selectedCustomerZone !== 'hall' || !state.selectedCustomerId) return false;
  const res = await Engine.dispatch(state, { seat: 0, type: 'RESERVE_CUSTOMER', targetUid: state.selectedCustomerId }, uiResolver);
  if (!res.ok) { showToast(res.message, 'rose'); return false; }
  state.selectedCustomerId = null; state.selectedCustomerZone = null; state.detailStripHtml = '';
  SFX.coin();
  if (state.isScriptedTut && state.tutorialActive && (state.coachIdx === 15 || state.coachIdx === 16)) {
    state.coachIdx = 17;
  }
  render();
  return true;
}

async function reserveBlind() {
  const res = await Engine.dispatch(state, { seat: 0, type: 'RESERVE_BLIND' }, uiResolver);
  if (!res.ok) { showToast(res.message, 'rose'); return false; }
  SFX.coin();
  render();
  return true;
}

async function playSelectedAbility() {
  const card = getSelectedHand().find(c => c.kind === 'ability');
  if (!card) return false;
  const res = await Engine.dispatch(state, { seat: 0, type: 'PLAY_ABILITY', cardUid: card.uid }, uiResolver);
  if (!res.ok) { showToast(res.message, 'rose'); return false; }
  state.selectedHandIds = []; state.detailStripHtml = '';
  SFX.coin();
  render();
  return true;
}
