/**
 * 玩家操作（选牌详情、弃牌换精力、入锅、烹饪、取回、厨具技能、上菜、刷新、预约、能力卡）
 */
// ==================== PLAYER ACTIONS ====================
const getSelectedHand = () => state.hand.filter(c => state.selectedHandIds.includes(c.uid));
const getSelectedCustomer = () => {
  if (!state.selectedCustomerId) return null;
  if (state.selectedCustomerZone === 'hall') return state.hall.find(c => c.uid === state.selectedCustomerId);
  if (state.selectedCustomerZone === 'reserved') return state.reservedCustomers.find(c => c.uid === state.selectedCustomerId);
  return null;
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
    state.detailStripHtml = `<strong class="text-sky-300">${c.icon} ${c.name}</strong>（能力 · ${c.cost}精力）<br/><span class="text-amber-100/85">${fmtText(c.effect || '无。')}</span>`;
  } else {
    const costLabel = c.costType === 'discard' ? '弃1手牌' : `消耗 ${c.cost || 0}⚡`;
    state.detailStripHtml = `<strong class="text-amber-200">${c.icon} ${c.name}</strong>（${c.flavor} · ${costLabel} · 美味 ${c.baseVal}+${c.cookBonus} · ${(c.tags || []).join('/')}）<div class="text-amber-50/90 mt-0.5">${fmtText(c.effect || '无。')}</div>${fmtFlavor(c.flavorText)}`;
  }
}

function discardSelectedForStamina() {
  const ings = getSelectedHand().filter(c => c.kind === 'ingredient');
  if (!ings.length) return;
  ings.forEach(c => {
    state.hand = state.hand.filter(x => x.uid !== c.uid);
    state.discard.push(c);
  });
  const gain = ings.length * 2;
  state.stamina += gain;
  state.selectedHandIds = [];
  state.detailStripHtml = '';
  SFX.coin();
  showToast(`弃 ${ings.length} 张食材，获得 +${gain} 精力！`, 'amber');
  advanceCoach(9); advanceCoach(15);
  if (state.tutorialActive && state.stage === 1 && state.tutorialStep === 0) state.tutorialStep = 1;
  render();
}

function stageSelectedToCookware(cwId) {
  const cw = state.cookware.find(x => x.id === cwId);
  if (!cw || cw.rested || cw.frozen > 0 || cw.dish) return;
  const sel = getSelectedHand().filter(c => c.kind === 'ingredient');
  if (!sel.length) { showToast('请先选中手牌食材！', 'rose'); return; }
  const space = cw.cap - cw.staged.length;
  if (sel.length > space) { showToast(`${cw.name} 仅剩 ${space} 个空位！`, 'rose'); return; }

  // Pay each ingredient's own usage stamina cost (no extra cookware staging fee)
  const ingStamina = sel.reduce((sum, c) => sum + (c.cost || 0), 0);
  if (state.stamina < ingStamina) {
    showToast(`精力不足！投入所选食材需消耗 ${ingStamina} 精力。`, 'rose');
    return;
  }
  state.stamina -= ingStamina;
  sel.forEach(c => {
    state.hand = state.hand.filter(x => x.uid !== c.uid);
    cw.staged.push(c);
  });
  state.selectedHandIds = [];
  state.detailStripHtml = '';
  SFX.click();
  showToast(`已投入 ${cw.name}（付食材费 ${ingStamina}⚡）`, 'amber');
  if (state.isScriptedTut && state.coachIdx === 12) { state.activeMidTab = 'kitchen'; }
  advanceCoach(12);
  if (state.tutorialActive && state.stage === 1 && state.tutorialStep <= 1) state.tutorialStep = 2;
  render();
}

function cookInCookware(cwId) {
  const cw = state.cookware.find(x => x.id === cwId);
  if (!cw || cw.rested || cw.frozen > 0 || cw.dish || !cw.staged.length) return;
  if (state.stamina < cw.cost) { showToast(`精力不足！烹饪需要 ${cw.cost} 精力。`, 'rose'); return; }
  const discardNeeded = cw.staged.filter(i => i.costType === 'discard').length;
  if (state.hand.length < discardNeeded) { showToast(`手牌不足！秘盐烹饪需弃置 ${discardNeeded} 张手牌。`, 'rose'); return; }

  state.stamina -= cw.cost;
  for (let i = 0; i < discardNeeded; i++) {
    const d = state.hand.pop();
    if (d) state.discard.push(d);
  }
  cw.dish = evaluateCookGroup(cw.staged, cw);
  cw.staged = [];
  SFX.cook();
  showToast(cw.dish.isPoison ? `⚠️ ${cw.dish.name} 含毒！` : `✨ 出锅：${cw.dish.name}（美味 ${cw.dish.total}）`, cw.dish.isPoison ? 'purple' : 'emerald');
  if (cw.dish.triggers && cw.dish.triggers.length) {
    cw.dish.triggers.forEach(t => { showToast(`✨ ${t}`, 'amber'); addLog(t); });
  }
  addLog(`${cw.name} 烹饪出 ${cw.dish.name}（美味 ${cw.dish.total}）。`);
  advanceCoach(13);
  if (state.tutorialActive && state.stage === 1 && state.tutorialStep <= 2) state.tutorialStep = 3;
  render();
}

function returnStaged(cwId) {
  const cw = state.cookware.find(x => x.id === cwId);
  if (!cw || cw.dish || !cw.staged.length) return;
  let refund = 0;
  cw.staged.forEach(c => { refund += (c.cost || 0); state.hand.push(c); });
  state.stamina += refund;
  cw.staged = [];
  SFX.click();
  if (refund > 0) showToast(`已取回食材并退还 ${refund}⚡`, 'amber');
  render();
}

function useCookwareSkill(cwId) {
  const cw = state.cookware.find(x => x.id === cwId);
  if (!cw || cw.rested || cw.frozen > 0 || cw.dish) return;
  if (cw.id === 'wok') {
    if (!state.customerDeck.length) { showToast('顾客牌堆已空！', 'rose'); return; }
    cw.rested = true;
    if (state.hall.length >= 6) state.hall.pop();
    state.hall.push(state.customerDeck.pop());
    SFX.coin();
    showToast('黑铁炒锅休息：拉来 1 位新顾客！', 'emerald');
    closeModal(); render();
  } else if (cw.id === 'grill') {
    if (state.stamina < 2) { showToast('精力不足！发动【矮人烤架】需要支付2精力。', 'rose'); return; }
    const ings = state.discard.filter(c => c.kind === 'ingredient');
    if (!ings.length) { showToast('弃牌堆没有食材！', 'rose'); return; }
    closeModal();
    openCardPickerModal('矮人烤架（休息并付2⚡）· 召回并直接烹饪', ings, (picked) => {
      state.stamina -= 2;
      state.discard = state.discard.filter(c => c.uid !== picked.uid);
      cw.dish = evaluateCookGroup([picked], cw);
      cw.staged = [];
      cw.rested = true;
      SFX.cook();
      const msg = `因为【矮人烤架】的效果，召回【${picked.name}】并直接烹饪出${cw.dish.name}（美味${cw.dish.total}）！`;
      showToast(`🔥 ${msg}`, 'emerald');
      addLog(msg);
      render();
    });
  }
}

function serveToSelected(dishCwId = null) {
  const target = getSelectedCustomer();
  if (!target) { showToast('请先选中 1 位顾客！', 'rose'); return; }

  const dishes = [];
  if (dishCwId) {
    const cw = state.cookware.find(x => x.id === dishCwId);
    if (cw && cw.dish) dishes.push({ cw, dish: cw.dish });
  } else {
    const ready = state.cookware.filter(x => x.dish);
    if (!getSelectedHand().filter(c => c.kind === 'ingredient').length && ready.length) {
      dishes.push({ cw: ready[0], dish: ready[0].dish });
    }
  }
  const rawIngs = getSelectedHand().filter(c => c.kind === 'ingredient');
  if (!dishes.length && !rawIngs.length) { showToast('请先选菜肴或食材！', 'rose'); return; }

  const addSat = dishes.length + rawIngs.filter(c => !c.freeRawSatiety).length;
  const eaten = target.eaten || 0;
  if (addSat > 0 && eaten >= target.satiety) {
    showToast(`${target.name} 已吃饱（${eaten}/${target.satiety}）！`, 'rose'); return;
  }
  if (addSat > target.satiety - eaten) {
    showToast(`饱腹圈不足！还剩 ${target.satiety - eaten} 个空圈。`, 'rose'); return;
  }
  // Pay raw ingredient usage cost
  const rawStaCost = rawIngs.reduce((s, c) => s + (c.cost || 0), 0);
  const rawDiscardCost = rawIngs.filter(c => c.costType === 'discard').length;
  if (state.stamina < rawStaCost) {
    showToast(`精力不足！直接使用食材需要 ${rawStaCost} 精力。`, 'rose'); return;
  }
  if ((state.hand.length - rawIngs.length) < rawDiscardCost) {
    showToast(`手牌不足！使用秘盐需弃置 ${rawDiscardCost} 张手牌。`, 'rose'); return;
  }
  state.stamina -= rawStaCost;

  let totalDelic = 0, poison = false, poisonSrc = '', draw = 0, sta = 0, exTraf = 0, exGold = 0, dbl = false, hallBuff = 0, purge = false;
  const names = [];
  const effectMsgs = [];
  dishes.forEach(({ cw, dish }) => {
    names.push(dish.name); totalDelic += dish.total;
    if (dish.isPoison) { poison = true; poisonSrc = dish.name; }
    draw += dish.drawOnServe || 0; sta += dish.staminaOnServe || 0;
    exTraf += dish.trafficBonus || 0; exGold += dish.goldBonus || 0;
    if (dish.doubleGold) { dbl = true; effectMsgs.push('因为【精灵秘盐】的效果，资金翻倍'); }
    if (dish.hallTrafficBuff) { hallBuff += dish.hallTrafficBuff; effectMsgs.push(`因为${dish.name}的效果，大厅客流量+${dish.hallTrafficBuff}`); }
    if (dish.drawOnServe) effectMsgs.push(`因为${dish.name}或厨具效果，抽${dish.drawOnServe}张牌`);
    if (dish.staminaOnServe) effectMsgs.push(`因为${dish.name}的效果，获得${dish.staminaOnServe}精力`);
    if (dish.trafficBonus) effectMsgs.push(`因为${dish.name}的效果，客流量+${dish.trafficBonus}`);
    if (dish.goldBonus) effectMsgs.push(`因为${dish.name}的效果，资金+${dish.goldBonus}`);
    if (dish.purgeHall) { purge = true; effectMsgs.push(`因为${dish.name}的效果，弃掉大厅所有流浪汉`); }
    if (dish.searchAnimalOnServe) {
      const animals = state.deck.filter(x => x.kind === 'ingredient' && x.tags.includes('动物'));
      if (animals.length) {
        const pick = animals[Math.floor(Math.random() * animals.length)];
        state.deck = state.deck.filter(x => x.uid !== pick.uid);
        state.hand.push(pick);
        effectMsgs.push(`因为【岩甲野猪】的效果，从牌组将【${pick.name}】加入手牌`);
      }
    }
    dish.ingredients.forEach(i => state.discard.push(i));
    cw.dish = null; cw.rested = true;
  });
  rawIngs.forEach(ing => {
    names.push(ing.name);
    if (ing.rawPoison || (ing.rawPoisonChance && Math.random() < ing.rawPoisonChance)) {
      poison = true; poisonSrc = ing.name;
    }
    totalDelic += ing.baseVal || 0;
    if (ing.freeRawSatiety) effectMsgs.push(`因为【${ing.name}】的效果，不占饱腹度`);
    if (ing.drawOnServe) { draw += ing.drawOnServe; effectMsgs.push(`因为【${ing.name}】的效果，抽${ing.drawOnServe}张牌`); }
    if (ing.staminaOnServe) { sta += ing.staminaOnServe; effectMsgs.push(`因为【${ing.name}】的效果，获得${ing.staminaOnServe}精力`); }
    if (ing.trafficBonusOnServe) { exTraf += ing.trafficBonusOnServe; effectMsgs.push(`因为【${ing.name}】的效果，客流量+${ing.trafficBonusOnServe}`); }
    if (ing.goldBonusOnServe) { exGold += ing.goldBonusOnServe; effectMsgs.push(`因为【${ing.name}】的效果，资金+${ing.goldBonusOnServe}`); }
    if (ing.purgeHall) { purge = true; effectMsgs.push(`因为【${ing.name}】的效果，弃掉大厅所有流浪汉`); }
    state.hand = state.hand.filter(x => x.uid !== ing.uid);
    state.discard.push(ing);
  });
  for (let i = 0; i < rawDiscardCost; i++) {
    const d = state.hand.pop();
    if (d) state.discard.push(d);
  }
  state.selectedHandIds = [];

  if (poison) {
    removeCustomer(target.uid, state.selectedCustomerZone);
    state.selectedCustomerId = null; state.selectedCustomerZone = null; state.detailStripHtml = '';
    SFX.poison();
    const pMsg = `因为【${poisonSrc}】的中毒效果，弃掉了【${target.name}】！`;
    showToast(`☠️ ${pMsg}`, 'purple');
    addLog(pMsg, 'enemy');
    render(); return;
  }

  if (draw) drawFor('player', draw);
  if (sta) state.stamina += sta;
  if (purge) { state.hall = state.hall.filter(c => !c.isVagabond); refillHall(); }
  effectMsgs.forEach(m => { showToast(`✨ ${m}`, 'amber'); addLog(m); });

  target.eaten = eaten + addSat;
  target.fedDelic = (target.fedDelic || 0) + totalDelic;
  target.pendingTraffic = (target.pendingTraffic || 0) + exTraf;
  target.pendingGold = (target.pendingGold || 0) + exGold;
  target.pendingDoubleGold = Boolean(target.pendingDoubleGold || dbl);
  target.pendingHallBuff = (target.pendingHallBuff || 0) + hallBuff;

  const rem = remReqOf(target);
  if (rem > 0) {
    SFX.cook();
    showCustomerDetail(target);
    const full = target.eaten >= target.satiety;
    showToast(full ? `${target.name} 已吃饱仍差 ${rem} 美味，回合结束清零。` : `投喂 ${target.name} +${totalDelic}美味，还差 ${rem}。`, full ? 'purple' : 'amber');
    addLog(`投喂 ${target.name}【${names.join('+')}】(+${totalDelic})，饱腹 ${target.eaten}/${target.satiety}，余求 ${rem}。`);
    advanceCoach(2);
    render(); return;
  }

  // Satisfied!
  removeCustomer(target.uid, state.selectedCustomerZone);
  const got = effTraffic(target);
  state.ownedCustomers.push({ ...target, traffic: got, rested: false, eaten: 0, fedDelic: 0 });
  state.bonusTraffic += target.pendingTraffic || 0;
  let goldGain = (target.gold || 0) + (target.pendingGold || 0);
  if (target.pendingDoubleGold) goldGain *= 2;
  state.gold += goldGain;

  let hb = target.pendingHallBuff || 0;
  if (target.onServe === 'draw1') { drawFor('player', 1); showToast(`✨ 因为【${target.name}】的效果，抽1张牌！`, 'emerald'); addLog(`因为【${target.name}】的效果，抽1张牌。`); }
  if (target.onServe === 'stamina1') { state.stamina += 1; showToast(`✨ 因为【${target.name}】的效果，获得1精力！`, 'emerald'); addLog(`因为【${target.name}】的效果，获得1精力。`); }
  if (target.onServe === 'stamina2') { state.stamina += 2; showToast(`✨ 因为【${target.name}】的效果，获得2精力！`, 'emerald'); addLog(`因为【${target.name}】的效果，获得2精力。`); }
  if (target.onServe === 'buffHall1') { hb += 1; showToast(`✨ 因为【${target.name}】的效果，大厅其他顾客客流量+1！`, 'emerald'); addLog(`因为【${target.name}】的效果，大厅其他顾客客流量+1。`); }
  if (hb > 0) state.hall.forEach(c => { if (!c.isVagabond) c.traffic += hb; });

  state.selectedCustomerId = null; state.selectedCustomerZone = null; state.detailStripHtml = '';
  SFX.serve();
  showToast(`🎉 满足 ${target.name}！客流+${got} 💰+${goldGain}`, 'emerald');
  addLog(`满足 ${target.name}！客流+${got}，资金+${goldGain}。`);
  if (state.isScriptedTut && state.tutPhase === 0 && target.id === 'c_traveler') {
    state.tutPhase = 1;
    state.tutorialStep = 1;
    state.isEnemyActing = true;
    render(); // Immediately remove purchased tut_c1 from the hall and update owned count!
    (async () => {
      await playVN([
        { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', text: '“切！你的食材真是羸弱！光靠生吃小番茄可赢不了！”' },
        { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', text: '“真正的厨师就得讲究烹饪！把食材放进厨具煮熟，不仅美味度暴涨，还能触发秘密食谱加成。”' }
      ]);
      state.hall.push({ uid: 'tut_c_gourmet', id: 'c_gourmet', name: '挑剔老饕', icon: '🧐', traffic: 7, satiety: 2, req: 5, gold: 20, eaten: 0, fedDelic: 0, effect: '无。', flavorText: '只吃热锅现做的佳肴。' });
      SFX.click();
      render(); // Show gourmet in hall before Baruk mentions him!
      await playVN([
        { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', highlight: ['#enemy-cookware-row', '[data-hall-id="tut_c_gourmet"]'], text: '“正好大厅来了位挑剔老饕，看老子用【黑铁炒锅】露一手！”' }
      ]);
      await pokeSay('大厅进入了高要求顾客【挑剔老饕】（要求美味5）！', 780);
      const ec3 = state.enemyHand.find(x => x.uid === 'tut_ec3');
      state.enemyHand = state.enemyHand.filter(x => x.uid !== 'tut_ec3');
      if (ec3) state.enemyDiscard.push(ec3);
      state.enemyStamina = 2;
      SFX.coin();
      await pokeSay('巴鲁克 丢弃了【蜜露番茄】，获得了 2 点精力！', 720);
      const ec1 = state.enemyHand.find(x => x.uid === 'tut_ec1');
      state.enemyHand = state.enemyHand.filter(x => x.uid !== 'tut_ec1');
      state.enemyStamina = 1;
      state.enemyCookware[0].staged = [ec1 || { icon: '🍗', name: '平原咕咕鸡' }];
      SFX.click();
      await pokeSay('巴鲁克 将【平原咕咕鸡】放入了【黑铁炒锅】（付1⚡）！', 720);
      const ec2 = state.enemyHand.find(x => x.uid === 'tut_ec2');
      state.enemyHand = state.enemyHand.filter(x => x.uid !== 'tut_ec2');
      state.enemyCookware[0].staged.push(ec2 || { icon: '🌿', name: '月光葱' });
      SFX.click();
      await pokeSay('巴鲁克 将【月光葱】放入了【黑铁炒锅】（付0⚡）！', 720);
      state.enemyStamina = 0;
      const cookedIngs = state.enemyCookware[0].staged.slice();
      state.enemyCookware[0].staged = [];
      state.enemyCookware[0].dish = { name: '《月光葱爆肉》', total: 5, isPoison: false, ingredients: cookedIngs };
      SFX.cook();
      await pokeSay('巴鲁克 使用【黑铁炒锅】烹饪出了《月光葱爆肉》（美味5）！', 820);
      state.hall = state.hall.filter(x => x.uid !== 'tut_c_gourmet');
      state.enemyOwnedCustomers.push({ uid: 'tut_e_g', name: '挑剔老饕', icon: '🧐', traffic: 7, satiety: 2, req: 5, gold: 20, rested: false });
      cookedIngs.forEach(i => state.enemyDiscard.push(i));
      state.enemyCookware[0].dish = null; state.enemyCookware[0].rested = true;
      SFX.serve();
      await pokeSay('巴鲁克 向【挑剔老饕】上菜了《月光葱爆肉》，获得了【挑剔老饕】（客流+7）！', 880);
      await pokeSay('巴鲁克 选择了结束回合。', 620);
      hidePoke();
      state.hand = [
        { ...INGREDIENT_TEMPLATES.find(i => i.id === 'plains_chicken'), uid: 'tut_p_chk' },
        { ...INGREDIENT_TEMPLATES.find(i => i.id === 'moon_scallion'), uid: 'tut_p_sc' },
        { ...INGREDIENT_TEMPLATES.find(i => i.id === 'honey_berry'), uid: 'tut_p_tom2' },
        { ...INGREDIENT_TEMPLATES.find(i => i.id === 'fire_ginger'), uid: 'tut_p_gin' }
      ];
      state.hall = [
        { uid: 'tut_c_lady', id: 'c_princess', name: '微服大小姐', icon: '👑', traffic: 10, satiety: 2, req: 6, gold: 50, eaten: 0, fedDelic: 0, effect: '获得时：获得2精力。', flavorText: '只要一口热腾腾的鸡肉料理就会满意！' },
        { uid: 'tut_c_w1', id: 'c_slime_hunter', name: '见习猎人', icon: '🗡️', traffic: 4, satiety: 2, req: 3, gold: 10, eaten: 0, fedDelic: 0, effect: '无。' }
      ];
      state.turn = 2;
      state.stamina = 0;
      state.ownedCustomers.forEach(c => { c.rested = false; });
      hidePoke();
      state.isEnemyActing = false;
      await playVN([
        { side: 'player', name: '你 · 见习厨师', avatar: '👨‍🍳', text: '“好强！一锅就把高要求的客人抢走了……但我手上现在没有精力值啊。”' },
        { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', text: '“哈哈，连精力来源都不懂？刚刚赢得的客人可以【休息】给你 1 点精力，你也可以把多余的食材【吃掉】换 2 点精力！”' },
        { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', text: '“顺便提醒你，要是做完菜没法立刻满足贵宾，花 1 点精力把他【预约】下来，别人就抢不走了！”' }
      ]);
      state.coachIdx = 6;
      showToast('🎯 跟随黄色高亮框完成操作！', 'amber');
      render();
    })();
    return;
  }
  if (checkWinLoss()) { render(); return; }
  render();
}

function removeCustomer(uid, zone) {
  if (zone === 'hall') state.hall = state.hall.filter(c => c.uid !== uid);
  if (zone === 'reserved') state.reservedCustomers = state.reservedCustomers.filter(c => c.uid !== uid);
}

function refreshHallPaid() {
  if (state.isEnemyActing || state.gameOver) return;
  if (state.stamina < 1) { showToast('精力不足！刷新大厅需要1点精力。', 'rose'); return; }
  if (!state.customerDeck.length) { showToast('顾客牌堆已空！', 'rose'); return; }
  state.stamina -= 1;
  state.hall.forEach(c => { c.eaten = 0; c.fedDelic = 0; state.customerDeck.unshift(c); });
  state.hall = [];
  state.customerDeck = shuffle(state.customerDeck);
  refillHall();
  state.selectedCustomerId = null; state.selectedCustomerZone = null; state.detailStripHtml = '';
  SFX.coin();
  showToast('🔄 花费1精力重置了大厅顾客！', 'amber');
  addLog('花费1精力刷新了大厅顾客。');
  render();
}

function reserveSelected() {
  if (state.reservedCustomers.length >= 3 || state.stamina < 1) return;
  const t = state.selectedCustomerZone === 'hall' ? state.hall.find(c => c.uid === state.selectedCustomerId) : null;
  if (!t) return;
  state.stamina -= 1;
  state.hall = state.hall.filter(c => c.uid !== t.uid);
  state.reservedCustomers.push(t);
  state.selectedCustomerId = null; state.selectedCustomerZone = null; state.detailStripHtml = '';
  SFX.coin();
  showToast(`已预约 ${t.name}`, 'amber');
  advanceCoach(17);
  render();
}

function reserveBlind() {
  if (state.reservedCustomers.length >= 3 || state.stamina < 1 || !state.customerDeck.length) return;
  state.stamina -= 1;
  const c = state.customerDeck.pop();
  state.reservedCustomers.push(c);
  SFX.coin();
  showToast(`盲抽预约【${c.name}】`, 'amber');
  render();
}

function playSelectedAbility() {
  const sel = getSelectedHand();
  if (sel.length !== 1 || sel[0].kind !== 'ability') return;
  const card = sel[0];
  if (state.stamina < card.cost) { showToast(`需要 ${card.cost} 精力！`, 'rose'); return; }
  state.stamina -= card.cost;
  state.hand = state.hand.filter(c => c.uid !== card.uid);
  state.discard.push(card);
  state.selectedHandIds = []; state.detailStripHtml = '';

  if (card.id === 'meditate') { state.stamina += 2; SFX.coin(); showToast('冥想沉淀：+2精力！', 'amber'); render(); }
  else if (card.id === 'guild_supply') { drawFor('player', 2); SFX.coin(); showToast('商会补货：抽2张！', 'emerald'); render(); }
  else if (card.id === 'hunter_instinct') {
    state.stamina += 1; drawFor('player', 1);
    if (state.activeHuntMonster) damageMonster(1);
    else { SFX.coin(); showToast('猎手直觉：+1精力抽1张！', 'emerald'); }
    render();
  } else if (card.id === 'forage_fruit') {
    const top = state.deck.slice(-5).filter(c => c.kind === 'ingredient' && c.tags.includes('植物'));
    if (!top.length) { drawFor('player', 1); showToast('无植物，改为抽1张！', 'amber'); render(); return; }
    openCardPickerModal('林地采摘 · 选 1 张植物入手', top, (p) => {
      state.deck = state.deck.filter(c => c.uid !== p.uid);
      state.hand.push(p); SFX.coin(); render();
    });
  } else if (card.id === 'bard_call') {
    const ch = [];
    for (let i = 0; i < 3 && state.customerDeck.length; i++) ch.push(state.customerDeck.pop());
    if (!ch.length) { render(); return; }
    openCustomerPickerModal('吟游招徕 · 选 1 位进大厅', ch, (p) => {
      ch.forEach(c => { if (c.uid !== p.uid) state.customerDeck.unshift(c); });
      if (state.hall.length >= 6) state.hall.pop();
      state.hall.push(p); SFX.serve(); render();
    });
  }
}

