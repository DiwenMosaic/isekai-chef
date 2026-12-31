/**
 * 主界面与炉石酒馆风对战棋盘渲染
 */
// ==================== RENDER ====================
function stripMd(s) {
  return (s || '').replace(/\*\*([^*]+)\*\*/g, '$1');
}

function renderHome() {
  const grid = document.getElementById('home-enemy-grid');
  grid.innerHTML = ENEMIES.map(e => `
    <button data-jump-stage="${e.stage}" class="home-enemy-card text-left rounded-xl bg-stone-900/75 border border-amber-300/35 hover:border-amber-300 hover:bg-stone-800/85 p-3 flex flex-col justify-between transition shadow-lg">
      <div class="min-w-0 flex-1">
        <div class="flex items-center justify-between text-[10px] mb-1">
          <span class="px-1.5 py-0.5 rounded ${e.hasTutorial ? 'bg-amber-500/25 text-amber-200 border border-amber-400/35' : 'bg-rose-500/25 text-rose-200 border border-rose-400/35'} font-bold">第${e.stage}关${e.hasHunting ? '·狩猎' : ''}</span>
          <span class="text-amber-300/90">${e.difficulty}</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-2xl">${e.avatar}</span>
          <div class="min-w-0">
            <div class="font-bold text-sm text-amber-50 truncate">${e.name}</div>
            <div class="text-[10px] text-rose-200 truncate">${e.title}</div>
          </div>
        </div>
        <div class="home-enemy-desc text-[11px] text-amber-100/75 mt-1.5 line-clamp-3">${e.origin}</div>
      </div>
      <div class="home-enemy-skill mt-2 text-[10px] text-amber-300 font-semibold shrink-0">技能：${e.skill.name}（${e.skill.cost}⚡）</div>
    </button>
  `).join('');
  grid.querySelectorAll('[data-jump-stage]').forEach(b => b.addEventListener('click', () => startStage(Number(b.dataset.jumpStage), true)));
}

function render() {
  recalcTraffic();
  document.getElementById('hud-stage-badge').textContent = `${state.stage}关`;
  document.getElementById('hud-enemy-name').textContent = state.enemy.name;
  document.getElementById('hud-turn-badge').textContent = `T${state.turn}`;
  document.getElementById('hud-player-traffic').textContent = state.playerTraffic;
  document.getElementById('hud-enemy-traffic').textContent = state.enemyTraffic;
  document.getElementById('bar-player').style.width = `${Math.min(100, (state.playerTraffic / state.winGoal) * 50)}%`;
  document.getElementById('bar-enemy').style.width = `${Math.min(100, (state.enemyTraffic / state.winGoal) * 50)}%`;
  document.querySelectorAll('.win-goal-lbl').forEach(el => el.textContent = state.winGoal);

  document.getElementById('btn-enemy-info').textContent = state.enemy.avatar;
  document.getElementById('enemy-hand-count').textContent = state.enemyHand.length;
  document.getElementById('enemy-stamina').textContent = state.enemyStamina;
  document.getElementById('enemy-owned-count').textContent = state.enemyOwnedCustomers.length;
  document.getElementById('enemy-discard-count').textContent = state.enemyDiscard.length;
  document.getElementById('enemy-last-action').textContent = state.enemyLastAction;
  const halvedBadge = document.getElementById('hall-aura-badge');
  const showHalved = hasVagabond() || isHallHalvedForPlayer();
  halvedBadge.classList.toggle('hidden', !showHalved);
  halvedBadge.textContent = hasVagabond() ? '⚠️减半' : '⚠️本回合大厅减半';
  document.getElementById('deck-customer-count').textContent = state.customerDeck.length;

  // Curved Hearthstone enemy card backs fan
  const cbEl = document.getElementById('enemy-cardbacks');
  const showBacks = Math.min(7, state.enemyHand.length);
  if (showBacks) {
    let backsHtml = '';
    const mid = (showBacks - 1) / 2;
    for (let i = 0; i < showBacks; i++) {
      const rot = ((i - mid) * 6).toFixed(1);
      const y = Math.abs(i - mid) * 1.4;
      backsHtml += `<span class="dl-cardback" style="transform:translateY(${y}px) rotate(${rot}deg)"></span>`;
    }
    cbEl.innerHTML = backsHtml;
  } else {
    cbEl.innerHTML = '<span class="text-[10px] text-amber-200/55">空</span>';
  }

  // Enemy cookware mini stations
  const ecwRow = document.getElementById('enemy-cookware-row');
  ecwRow.innerHTML = state.enemyCookware.map(cw => `
    <button data-ecw-id="${cw.id}" class="cw-tile ${cw.dish ? 'has-dish' : ''} ${cw.frozen > 0 ? 'is-frozen' : ''} ${!cw.dish && cw.rested ? 'is-rested' : ''} rounded-xl px-2 py-1 text-[10px] flex items-center gap-1" title="悬停查看敌方${cw.name}">
      <span class="text-base leading-none">${cw.icon}</span>
      <span class="font-black ${cw.dish ? 'text-emerald-200' : 'text-amber-100'}">${cw.dish ? `✨${cw.dish.total}` : `${cw.staged.length}/${cw.cap}`}</span>
    </button>
  `).join('');
  ecwRow.querySelectorAll('[data-ecw-id]').forEach(b => b.addEventListener('click', () => {
    const cw = state.enemyCookware.find(x => x.id === b.dataset.ecwId);
    if (cw) { if (window.hideCardPreview) window.hideCardPreview(); openCookwareModal(cw, true); }
  }));

  // Tutorial banner (hidden during Spotlight Coach to prevent duplicate text)
  const tb = document.getElementById('tutorial-banner');
  const steps = TUTORIAL_STEPS[state.stage];
  if (state.tutorialActive && steps && !state.isScriptedTut && !state.isHuntTut) {
    const safeIdx = Math.max(0, Math.min(state.tutorialStep, steps.length - 1));
    tb.classList.remove('hidden');
    document.getElementById('tut-step-tag').textContent = `${safeIdx + 1}/${steps.length}`;
    document.getElementById('tut-step-text').textContent = steps[safeIdx] || '';
  } else {
    tb.classList.add('hidden');
  }

  // Player stats (pure numeric gems as requested)
  document.getElementById('stat-stamina').textContent = state.stamina;
  document.getElementById('stat-gold').textContent = state.gold;
  document.getElementById('stat-deck').textContent = state.deck.length;
  document.getElementById('stat-discard').textContent = state.discard.length;
  document.getElementById('owned-count').textContent = state.ownedCustomers.length;
  document.getElementById('reserved-count').textContent = state.reservedCustomers.length;
  document.getElementById('hunting-status-indicator').classList.toggle('hidden', !state.inHunting);
  document.getElementById('hunt-tab-badge').textContent = state.huntingUnlocked ? (state.inHunting ? '中' : '✓') : '🔒';

  // Keep legacy detail-strip hidden (replaced by Hearthstone hover/long-press preview card)
  const ds = document.getElementById('detail-strip');
  if (ds) ds.classList.add('hidden');

  // Buttons & Hearthstone End Turn dial label
  const sel = getSelectedHand();
  const selIngs = sel.filter(c => c.kind === 'ingredient');
  const selAbi = sel.length === 1 && sel[0].kind === 'ability';
  const target = getSelectedCustomer();
  const readyDishes = state.cookware.filter(c => c.dish);
  const canAddSat = target ? ((selIngs.length ? selIngs.filter(c => !c.freeRawSatiety).length : (readyDishes.length ? 1 : 0)) <= (target.satiety - (target.eaten || 0))) : false;

  document.getElementById('btn-act-discard').disabled = !selIngs.length;
  const discDrop = document.getElementById('hs-discard-drop');
  if (discDrop) discDrop.disabled = state.isEnemyActing || state.gameOver;
  document.getElementById('btn-act-ability').disabled = !selAbi || state.stamina < sel[0].cost;
  document.getElementById('btn-act-stage').disabled = !selIngs.length;
  document.getElementById('btn-act-serve').disabled = state.isEnemyActing || !(target && (selIngs.length || readyDishes.length) && canAddSat);
  document.getElementById('btn-end-turn').disabled = state.isEnemyActing;
  const etLbl = document.getElementById('endturn-label-main');
  if (etLbl) etLbl.innerHTML = state.isEnemyActing ? '敌方<br/>回合' : '结束<br/>回合';

  document.getElementById('btn-reserve-selected').disabled = !(state.selectedCustomerZone === 'hall' && target && state.stamina >= 1 && state.reservedCustomers.length < 3);
  document.getElementById('btn-refresh-hall').disabled = state.isEnemyActing || !(state.stamina >= 1 && state.customerDeck.length > 0);
  document.getElementById('btn-reserve-blind').disabled = state.isEnemyActing || !(state.stamina >= 1 && state.reservedCustomers.length < 3 && state.customerDeck.length > 0);

  renderHall();
  renderMidPanels();
  renderHand();
  requestAnimationFrame(updateCoach);
}

function renderHall() {
  const grid = document.getElementById('hall-grid');
  grid.innerHTML = state.hall.map(c => {
    const isSel = state.selectedCustomerZone === 'hall' && state.selectedCustomerId === c.uid;
    const eff = effTraffic(c);
    const rem = remReqOf(c);
    const eaten = c.eaten || 0;
    const full = eaten >= c.satiety;
    return `
      <button data-hall-id="${c.uid}" class="hs-cus-minion ${c.isVagabond ? 'hazarded' : ''} ${full ? 'is-full' : (eaten > 0 ? 'is-feeding' : '')} ${isSel ? 'selected' : ''}">
        <span class="hs-cus-badge-req" title="所需美味值">${rem}${rem < c.req ? `<small class="opacity-70 ml-0.5 text-[8px]">*</small>` : ''}</span>
        <span class="hs-cus-badge-traf" title="客流量">+${eff}</span>
        <div class="hs-cus-portrait">${c.icon}</div>
        <div class="hs-cus-name">${c.name}</div>
        ${renderSatietyDots(c)}
      </button>
    `;
  }).join('');
  grid.querySelectorAll('[data-hall-id]').forEach(el => {
    el.addEventListener('click', () => {
      SFX.click();
      const c = state.hall.find(x => x.uid === el.dataset.hallId);
      if (!c) return;
      if (state.selectedCustomerZone === 'hall' && state.selectedCustomerId === c.uid) {
        state.selectedCustomerId = null; state.selectedCustomerZone = null; state.detailStripHtml = '';
      } else {
        state.selectedCustomerId = c.uid; state.selectedCustomerZone = 'hall'; showCustomerDetail(c);
        if (state.isScriptedTut && state.tutorialActive) {
          if (state.coachIdx === 1 && c.uid === 'tut_c1') state.coachIdx = 2;
          else if (state.coachIdx === 4 && c.uid === 'tut_c1') state.coachIdx = 5;
          else if (state.coachIdx === 16 && c.uid === 'tut_c_lady') state.coachIdx = 17;
        }
      }
      render();
    });
  });
}

function renderMidPanels() {
  const tabs = ['kitchen', 'hunting', 'owned', 'reserved'];
  tabs.forEach(t => {
    const btn = document.getElementById(`tab-${t}`);
    const pan = document.getElementById(`panel-${t}`);
    const active = state.activeMidTab === t;
    btn.className = active ? 'hs-tab active' : 'hs-tab';
    pan.classList.toggle('hidden', !active);
  });

  // Player 3 Hearthstone cookware stations
  const pk = document.getElementById('panel-kitchen');
  pk.innerHTML = state.cookware.map(cw => {
    const free = cw.cap - cw.staged.length;
    const stagedIcons = cw.staged.map(i => `<span class="text-xs leading-none" title="${i.name}">${i.icon}</span>`).join('');
    return `
      <button data-cw-id="${cw.id}" class="cw-tile ${cw.dish ? 'has-dish' : ''} ${cw.frozen > 0 ? 'is-frozen' : ''} ${!cw.dish && cw.rested ? 'is-rested' : ''} rounded-xl p-2 flex flex-col items-center justify-between gap-1">
        <div class="w-full flex items-center justify-between text-[10px]">
          <span class="font-black text-amber-200 truncate">${cw.name}</span>
          ${cw.dish
            ? '<span class="px-1.5 py-0.5 rounded-full bg-emerald-400 text-stone-950 font-black text-[9px] shrink-0">拖去上菜</span>'
            : `<span class="font-black text-amber-300 shrink-0">⚡${cw.cost}</span>`}
        </div>
        <div class="flex items-center justify-center gap-1.5 min-h-[26px]">
          <span class="text-2xl leading-none">${cw.icon}</span>
          ${cw.dish
            ? `<div class="text-left leading-tight"><div class="text-[11px] font-black text-emerald-200">美味 ${cw.dish.total}</div><div class="text-[9px] text-emerald-100/80 truncate max-w-[78px]">${cw.dish.name.replace(/[《》]/g, '')}</div></div>`
            : stagedIcons ? `<div class="flex items-center gap-0.5 bg-stone-950/60 px-1.5 py-0.5 rounded-full border border-amber-300/35">${stagedIcons}</div>` : ''}
        </div>
        <div class="text-[10px] font-bold ${cw.dish ? 'text-emerald-200' : 'text-amber-100/85'}">
          ${cw.frozen > 0 ? `❄️ 冻结 ${cw.frozen} 回合` : cw.dish ? '按住拖动上菜 / 点击详情' : cw.rested ? '休息中' : `空位 ${free}/${cw.cap}${cw.staged.length ? ' · 点我烹饪' : ''}`}
        </div>
      </button>
    `;
  }).join('');
  pk.querySelectorAll('[data-cw-id]').forEach(b => b.addEventListener('click', () => {
    SFX.click();
    if (window.hideCardPreview) window.hideCardPreview();
    const cw = state.cookware.find(x => x.id === b.dataset.cwId);
    if (cw) { openCookwareModal(cw, false); requestAnimationFrame(updateCoach); }
  }));

  // Hunting
  const ph = document.getElementById('panel-hunting');
  if (!state.huntingUnlocked) {
    ph.innerHTML = `<div class="p-3 text-center text-xs text-amber-100/60 border border-dashed border-amber-300/35 rounded-xl">🔒 第 3 关解锁狩猎环节</div>`;
  } else if (state.activeHuntMonster) {
    const m = state.activeHuntMonster;
    ph.innerHTML = `
      <div class="monster-card rounded-xl p-2 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-3xl">${m.icon}</span>
          <div class="text-xs">
            <div class="font-bold">${m.name}（伤 ${m.dmg}/${m.hp}）</div>
            <div class="text-[10px] text-amber-200">食材 ${m.baseVal}+${m.cookBonus} · 攻击消耗 ${m.atk}⚡</div>
          </div>
        </div>
        <div class="flex gap-1 shrink-0">
          <button id="btn-strike-mon" class="btn-crimson rounded-lg px-2.5 py-1.5 text-xs" ${state.stamina < m.atk ? 'disabled' : ''}>⚔️-${m.atk}⚡</button>
          <button id="btn-exit-hunt" class="btn-slate rounded-lg px-2 py-1.5 text-[10px]">退出</button>
        </div>
      </div>
    `;
    document.getElementById('btn-strike-mon').addEventListener('click', () => {
      state.stamina -= m.atk;
      damageMonster(1);
      if (window.spawnFloatText) window.spawnFloatText(document.getElementById('panel-hunting'), '-1 HP', 'rose');
      render();
    });
    document.getElementById('btn-exit-hunt').addEventListener('click', exitHuntForceEnd);
  } else {
    ph.innerHTML = `
      <div class="flex gap-1.5 mb-1.5">
        <button data-hunt-lv="1" class="flex-1 btn-slate rounded-lg py-1 text-[11px] font-bold text-emerald-200">Lv.1 荒原</button>
        <button data-hunt-lv="2" class="flex-1 btn-slate rounded-lg py-1 text-[11px] font-bold text-amber-200">Lv.2 森林</button>
        <button data-hunt-lv="3" class="flex-1 btn-slate rounded-lg py-1 text-[11px] font-bold text-rose-200">Lv.3 龙谷</button>
      </div>
      ${state.huntChoices.length ? `
        <div class="grid grid-cols-3 gap-1.5">
          ${state.huntChoices.map(m => `
            <button data-select-mon="${m.uid}" class="monster-card rounded-xl p-1 text-center text-[10px]">
              <div class="text-lg leading-tight">${m.icon}</div>
              <div class="font-bold truncate">${m.name}</div>
              <div class="text-rose-200">攻${m.atk}/血${m.hp}</div>
            </button>
          `).join('')}
        </div>
      ` : ''}
    `;
    ph.querySelectorAll('[data-hunt-lv]').forEach(b => b.addEventListener('click', () => enterHuntLv(Number(b.dataset.huntLv))));
    ph.querySelectorAll('[data-select-mon]').forEach(b => b.addEventListener('click', () => {
      const m = state.huntChoices.find(x => x.uid === b.dataset.selectMon);
      if (!m) return;
      SFX.click();
      if (window.hideCardPreview) window.hideCardPreview();
      if (state.isHuntTut && state.huntCoachIdx === 2 && m.uid === 'tut_hunt_slime') state.huntCoachIdx = 3;
      openMonsterPreviewModal(m);
      requestAnimationFrame(updateCoach);
    }));
  }

  // Owned customers
  const po = document.getElementById('panel-owned');
  po.innerHTML = state.ownedCustomers.length
    ? state.ownedCustomers.map(c => `
      <button data-rest-cus="${c.uid}" class="rounded-xl p-1.5 text-left border transition flex flex-col gap-0.5 ${c.rested ? 'opacity-60 bg-stone-900/80 border-stone-600 text-stone-300' : 'bg-gradient-to-br from-emerald-950/90 to-stone-900/95 border-emerald-400/60 hover:border-amber-300 text-emerald-50 shadow-md'}">
        <div class="w-full flex items-center justify-between gap-1">
          <span class="text-xl leading-none">${c.icon}</span>
          <span class="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-emerald-600 text-white">+${c.traffic}</span>
        </div>
        <div class="text-[10px] font-bold truncate">${c.name}</div>
        <div class="flex items-center justify-between text-[9px] ${c.rested ? 'text-stone-400' : 'text-emerald-200/90'}">
          <span>${c.rested ? '休息中' : '就绪+1⚡'}</span>
          ${c.restSkill ? '<span class="px-1 rounded bg-amber-500/30 text-amber-200 font-bold">✨</span>' : ''}
        </div>
      </button>
    `).join('')
    : '<div class="col-span-full text-center text-xs text-amber-100/50 py-3">尚无顾客</div>';
  po.querySelectorAll('[data-rest-cus]').forEach(b => b.addEventListener('click', () => {
    const c = state.ownedCustomers.find(x => x.uid === b.dataset.restCus);
    if (!c) return;
    SFX.click();
    if (window.hideCardPreview) window.hideCardPreview();
    openOwnedCustomerModal(c);
    requestAnimationFrame(updateCoach);
  }));

  // Reserved customers (also Hearthstone minion tiles!)
  const pr = document.getElementById('panel-reserved');
  pr.innerHTML = state.reservedCustomers.length
    ? state.reservedCustomers.map(c => {
        const isSel = state.selectedCustomerZone === 'reserved' && state.selectedCustomerId === c.uid;
        return `<button data-res-id="${c.uid}" class="hs-cus-minion ${isSel ? 'selected' : ''}" style="min-height:74px;padding:4px">
          <span class="hs-cus-badge-req">${remReqOf(c)}</span>
          <span class="hs-cus-badge-traf">+${c.traffic}</span>
          <div class="hs-cus-portrait" style="width:34px;height:34px;font-size:19px">${c.icon}</div>
          <div class="hs-cus-name">${c.name}</div>
          ${renderSatietyDots(c)}
        </button>`;
      }).join('')
    : '<div class="col-span-3 text-center text-xs text-amber-100/55 border border-dashed border-amber-300/30 rounded-xl py-4">拖大厅顾客至此或用【预约】保留贵宾（0/3）</div>';
  pr.querySelectorAll('[data-res-id]').forEach(b => b.addEventListener('click', () => {
    const c = state.reservedCustomers.find(x => x.uid === b.dataset.resId);
    if (!c) return;
    state.selectedCustomerZone = 'reserved'; state.selectedCustomerId = c.uid; showCustomerDetail(c);
    if (c.uid === 'tut_c_lady') advanceCoach(19);
    SFX.click(); render();
  }));
}

function renderHand() {
  const row = document.getElementById('hand-row');
  // 竖屏手牌可横向滚动：重绘会清空 scrollLeft，这里先记下，渲染完还原，避免选中/出牌后手牌“跳回最左”
  const prevScrollLeft = row.scrollLeft;
  const count = state.hand.length;
  const mid = (count - 1) / 2;
  const isPortrait = orientation === 'portrait';

  row.innerHTML = state.hand.map((c, idx) => {
    const isSel = state.selectedHandIds.includes(c.uid);
    const offset = idx - mid;
    const maxAngle = isPortrait ? 0 : Math.min(4.2, count > 1 ? 18 / count : 0);
    const rot = (offset * maxAngle).toFixed(2);
    const fanY = isPortrait ? 0 : Math.round(Math.abs(offset) * Math.abs(offset) * 1.6);
    const fanMl = isPortrait ? 0 : (idx === 0 ? 0 : (count > 8 ? Math.max(-44, Math.round(860 / count) - 102) : (count > 6 ? -8 : 10)));
    const styleVars = `style="--fan-rot:${rot}deg;--fan-y:${fanY}px;--fan-ml:${fanMl}px"`;
    const shortEff = stripMd(c.effect || '无。');

    if (c.kind === 'ability') {
      return `<button data-hand-id="${c.uid}" class="hs-card tcg-ability ${isSel ? 'selected' : ''}" ${styleVars}>
        <span class="hs-card-cost bg-blue-700 text-blue-50">⚡${c.cost || 0}</span>
        <span class="hs-card-orb bg-sky-500 text-white">能</span>
        <div class="hs-card-art"><span>${c.icon}</span></div>
        <div class="hs-card-ribbon">${c.name}</div>
        <div class="hs-card-desc">${shortEff}</div>
        <span class="hs-card-type-pill">能力卡</span>
      </button>`;
    }

    const costText = c.costType === 'discard' ? '弃1' : `⚡${c.cost || 0}`;
    const costCls = c.costType === 'discard' ? 'bg-purple-800 text-purple-100' : ((c.cost || 0) > 0 ? 'bg-amber-500 text-amber-950' : 'bg-stone-700 text-amber-50');
    return `<button data-hand-id="${c.uid}" class="hs-card ${c.isLoot ? 'tcg-loot' : 'tcg-ing'} ${isSel ? 'selected' : ''}" ${styleVars}>
      <span class="hs-card-cost ${costCls}">${costText}</span>
      <span class="hs-card-orb flavor-${c.flavor}">${c.flavor || '鲜'}</span>
      <div class="hs-card-art"><span>${c.icon}</span></div>
      <div class="hs-card-ribbon">${c.name}</div>
      <div class="hs-card-desc">${shortEff}</div>
      <span class="hs-card-gem-base" title="基础美味">${c.baseVal ?? 0}</span>
      <span class="hs-card-gem-bonus" title="烹饪加成">+${c.cookBonus ?? 0}</span>
    </button>`;
  }).join('');

  row.querySelectorAll('[data-hand-id]').forEach(el => {
    el.addEventListener('click', () => {
      SFX.click();
      const uid = el.dataset.handId;
      const card = state.hand.find(x => x.uid === uid);
      if (!card) return;
      if (card.kind === 'ability') {
        state.selectedHandIds = state.selectedHandIds.includes(uid) ? [] : [uid];
      } else {
        state.selectedHandIds = state.selectedHandIds.filter(id => {
          const cc = state.hand.find(x => x.uid === id);
          return cc && cc.kind === 'ingredient';
        });
        if (state.selectedHandIds.includes(uid)) state.selectedHandIds = state.selectedHandIds.filter(id => id !== uid);
        else state.selectedHandIds.push(uid);
      }
      if (state.selectedHandIds.includes(uid)) {
        showCardDetail(card);
      } else if (state.selectedHandIds.length > 0) {
        const lastCard = state.hand.find(x => x.uid === state.selectedHandIds[state.selectedHandIds.length - 1]);
        showCardDetail(lastCard);
      } else {
        state.detailStripHtml = '';
      }
      if (state.isScriptedTut && state.tutorialActive) {
        if (state.coachIdx === 0 && uid === 'tut_t1') state.coachIdx = 1;
        else if (state.coachIdx === 3 && uid === 'tut_t2') state.coachIdx = 4;
        else if (state.coachIdx === 8 && uid === 'tut_p_tom2') state.coachIdx = 9;
        else if (state.coachIdx === 10 && uid === 'tut_p_chk') state.coachIdx = 11;
        else if (state.coachIdx === 11 && uid === 'tut_p_sc') state.coachIdx = 12;
        else if (state.coachIdx === 14 && uid === 'tut_p_gin') state.coachIdx = 15;
      }
      render();
    });
  });

  // 还原重绘前的手牌横向滚动位置（竖屏）
  if (orientation === 'portrait') row.scrollLeft = prevScrollLeft;
}
