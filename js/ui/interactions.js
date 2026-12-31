/**
 * 炉石传说风格交互引擎：
 * 1. 悬停 / 触屏长按 显示完整放大卡牌情报，移开 / 松手立即消失
 * 2. 拖拽出牌与贝塞尔发光瞄准箭头（拖食材上菜/入锅/弃牌、拖能力卡施放、拖菜肴上菜、拖顾客预约）
 * 3. 飘字特效（客流、精力、美味、中毒等）
 */

(function () {
  const LONG_PRESS_MS = 220;
  const DRAG_THRESHOLD_PX = 10;

  let pressTimer = null;
  let activePreviewEl = null;
  let dragState = null; // { type, uid, cwId, startX, startY, curX, curY, pointerId, sourceEl, active, validTargets }
  let lastDragEndAt = 0;
  let lastLongPressAt = 0;
  let longPressFired = false;

  const getStage = () => document.getElementById('game-stage');
  const getPreview = () => document.getElementById('hs-preview-card');
  const getSvg = () => document.getElementById('hs-drag-overlay');
  const getCastZone = () => document.getElementById('hs-cast-zone');

  function clientToStage(clientX, clientY) {
    const sr = getStage().getBoundingClientRect();
    return {
      x: ((clientX - sr.left) / (sr.width || STAGE_W)) * STAGE_W,
      y: ((clientY - sr.top) / (sr.height || STAGE_H)) * STAGE_H
    };
  }

  function centerOfEl(el) {
    const r = toStageRect(el);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  // ==================== FLOATING COMBAT / GAIN FX ====================
  window.spawnFloatText = function (elOrPos, text, tone = 'emerald') {
    const layer = document.getElementById('hs-fx-layer');
    if (!layer) return;
    let x = STAGE_W / 2, y = STAGE_H / 2;
    if (elOrPos && typeof elOrPos === 'object' && typeof elOrPos.getBoundingClientRect === 'function') {
      const c = centerOfEl(elOrPos);
      x = c.x; y = c.y - 12;
    } else if (elOrPos && typeof elOrPos.x === 'number') {
      x = elOrPos.x; y = elOrPos.y;
    }
    const node = document.createElement('div');
    node.className = `hs-float-text ${tone}`;
    node.style.left = `${Math.max(40, Math.min(STAGE_W - 40, x))}px`;
    node.style.top = `${Math.max(40, Math.min(STAGE_H - 40, y))}px`;
    node.textContent = text;
    layer.appendChild(node);
    setTimeout(() => node.remove(), 1100);
  };

  // ==================== MAGNIFIED CARD PREVIEW HTML BUILDERS ====================
  function buildHandPreviewHtml(c) {
    if (!c) return '';
    if (c.kind === 'ability') {
      return `
        <div class="hs-big-card tone-ability">
          <div class="hs-big-corner left">⚡${c.cost || 0}</div>
          <div class="hs-big-corner right" style="background:linear-gradient(180deg,#0ea5e9,#0369a1)">能</div>
          <div class="hs-big-art" style="border-radius:12px"><span>${c.icon}</span></div>
          <div class="hs-big-title">${c.name}</div>
          <div class="hs-big-meta"><span class="hs-big-pill">能力卡</span><span class="hs-big-pill">消耗 ${c.cost || 0} 精力</span></div>
          <div class="hs-big-body">${fmtText(c.effect || '无。')}${c.flavorText ? `<div class="hs-big-flavor">${c.flavorText}</div>` : ''}</div>
          <div class="hs-big-hint">向上拖拽施放 · 单击选中</div>
        </div>
      `;
    }
    const isDiscard = c.costType === 'discard';
    const costCls = isDiscard ? 'purple' : ((c.cost || 0) > 0 ? 'amber' : '');
    const costText = isDiscard ? '弃1' : `⚡${c.cost || 0}`;
    const tags = (c.tags || []).map(t => `<span class="hs-big-pill">${t}</span>`).join('');
    return `
      <div class="hs-big-card ${c.isLoot ? 'tone-loot' : 'tone-ing'}">
        <div class="hs-big-corner left ${costCls}">${costText}</div>
        <div class="hs-big-corner right flavor-${c.flavor}">${c.flavor || '鲜'}</div>
        <div class="hs-big-art"><span>${c.icon}</span></div>
        <div class="hs-big-title">${c.name}${c.isLoot ? ' · 战利品' : ''}</div>
        <div class="hs-big-meta">${tags}</div>
        <div class="hs-big-body">${fmtText(c.effect || '无。')}${c.flavorText ? `<div class="hs-big-flavor">${c.flavorText}</div>` : ''}</div>
        <div class="hs-big-footer">
          <span class="hs-big-stat-chip amber">基础 ${c.baseVal ?? 0}</span>
          <span class="hs-big-stat-chip emerald">烹饪 +${c.cookBonus ?? 0}</span>
        </div>
        <div class="hs-big-hint">拖至顾客生吃 · 拖入锅中烹饪 · 拖至弃牌+2⚡</div>
      </div>
    `;
  }

  function buildCustomerPreviewHtml(c, zone) {
    if (!c) return '';
    const eff = zone === 'owned' ? (c.traffic || 0) : effTraffic(c);
    const rem = remReqOf(c);
    const eaten = c.eaten || 0;
    const isOwned = zone === 'owned';
    const statusPill = isOwned
      ? `<span class="hs-big-pill">${c.rested ? '休息中' : '就绪 · 点击休息'}</span>`
      : `<span class="hs-big-pill">饱腹 ${eaten}/${c.satiety}</span><span class="hs-big-pill">💰${c.gold ?? 0}</span>`;
    return `
      <div class="hs-big-card ${c.isVagabond ? 'tone-vagabond' : 'tone-customer'}">
        ${isOwned ? '' : `<div class="hs-big-corner left amber">${rem}</div>`}
        <div class="hs-big-corner right" ${c.isVagabond ? 'style="background:linear-gradient(180deg,#9333ea,#581c87)"' : ''}>+${eff}</div>
        <div class="hs-big-art"><span>${c.icon}</span></div>
        <div class="hs-big-title">${c.name}</div>
        <div class="hs-big-meta">
          ${statusPill}
          ${!isOwned && rem < c.req ? `<span class="hs-big-pill">原要求 ${c.req}</span>` : ''}
        </div>
        <div class="hs-big-body">
          ${isOwned ? '' : `<div style="margin-bottom:4px;display:flex;align-items:center;justify-content:space-between;font-size:10px;font-weight:800;"><span>饱腹进度</span>${renderSatietyDots(c)}</div>`}
          ${fmtText(c.effect || '无。')}
          ${c.flavorText ? `<div class="hs-big-flavor">${c.flavorText}</div>` : ''}
        </div>
        <div class="hs-big-footer">
          <span class="hs-big-stat-chip amber">${isOwned ? `💰${c.gold ?? 0}` : `需美味 ${rem}/${c.req}`}</span>
          <span class="hs-big-stat-chip emerald">客流 +${eff}</span>
        </div>
        ${zone === 'hall' ? `<div class="hs-big-hint">可拖至预约席(1⚡) · 接纳食材/菜肴</div>` : ''}
      </div>
    `;
  }

  function buildCookwarePreviewHtml(cw, isEnemy) {
    if (!cw) return '';
    const preview = cw.staged.length ? evaluateCookGroup(cw.staged, cw) : null;
    const status = cw.frozen > 0 ? `❄️ 冻结 ${cw.frozen} 回合` : cw.dish ? '✨ 已出锅待上菜' : cw.rested ? '休息中' : `空位 ${cw.cap - cw.staged.length}/${cw.cap}`;
    let inner = '';
    if (cw.dish) {
      inner = `<div><strong style="color:#065f46">${cw.dish.name}</strong>（美味 <strong>${cw.dish.total}</strong>${cw.dish.isPoison ? ' ⚠️毒' : ''}）</div>
        <div style="font-size:10px;margin-top:3px;">${cw.dish.ingredients.map(i => `${i.icon}${i.name}`).join(' + ')}</div>`;
    } else if (cw.staged.length) {
      inner = `<div>锅内：${cw.staged.map(i => `${i.icon}${i.name}`).join(' + ')}</div>
        <div style="font-size:10px;margin-top:3px;">预计：${preview.name}（美味 <strong>${preview.total}</strong>${preview.isPoison ? ' ⚠️毒' : ''}）</div>`;
    } else {
      inner = `<div>${cw.skillDesc}</div>`;
    }
    return `
      <div class="hs-big-card tone-cookware">
        <div class="hs-big-corner left amber">⚡${cw.cost}</div>
        <div class="hs-big-corner right">+${cw.cookBonus}</div>
        <div class="hs-big-art"><span>${cw.icon}</span></div>
        <div class="hs-big-title">${isEnemy ? '敌方 · ' : ''}${cw.name}</div>
        <div class="hs-big-meta"><span class="hs-big-pill">${status}</span><span class="hs-big-pill">容量 ${cw.cap}</span></div>
        <div class="hs-big-body">${inner}</div>
        ${!isEnemy ? `<div class="hs-big-hint">${cw.dish ? '拖至顾客上菜 · 点击打开详情' : '拖入食材 · 点击烹饪/发动技能'}</div>` : ''}
      </div>
    `;
  }

  function buildEnemyPreviewHtml() {
    const e = state.enemy;
    if (!e) return '';
    return `
      <div class="hs-big-card tone-enemy">
        <div class="hs-big-corner left amber">⚡${e.skill.cost}</div>
        <div class="hs-big-corner right rose" style="background:linear-gradient(180deg,#e11d48,#9f1239)">${e.stage}关</div>
        <div class="hs-big-art"><span>${e.avatar}</span></div>
        <div class="hs-big-title">${e.name} · ${e.title}</div>
        <div class="hs-big-meta"><span class="hs-big-pill">${e.persona}</span><span class="hs-big-pill">${e.difficulty}</span></div>
        <div class="hs-big-body">
          <div><strong>专属技能【${e.skill.name}】</strong>（${e.skill.cost}⚡）</div>
          <div style="margin-top:2px;">${fmtText(e.skill.desc)}</div>
          ${e.flavorText ? `<div class="hs-big-flavor">${e.flavorText}</div>` : ''}
        </div>
      </div>
    `;
  }

  function buildMonsterPreviewHtml(m) {
    if (!m) return '';
    return `
      <div class="hs-big-card tone-loot">
        <div class="hs-big-corner left rose" style="background:linear-gradient(180deg,#e11d48,#881337)">攻${m.atk}</div>
        <div class="hs-big-corner right" style="background:linear-gradient(180deg,#b45309,#78350f)">血${m.hp}</div>
        <div class="hs-big-art"><span>${m.icon}</span></div>
        <div class="hs-big-title">${m.name}（Lv.${m.level}）</div>
        <div class="hs-big-meta"><span class="hs-big-pill">${m.flavor}</span>${(m.tags || []).map(t => `<span class="hs-big-pill">${t}</span>`).join('')}</div>
        <div class="hs-big-body"><div><strong>战利品（0⚡）：</strong>美味 ${m.baseVal}+${m.cookBonus}</div><div style="margin-top:3px;">${fmtText(m.effect || '无。')}</div></div>
      </div>
    `;
  }

  function resolvePreviewForElement(el) {
    if (!el) return null;
    if (el.dataset.handId) {
      return buildHandPreviewHtml(state.hand.find(x => x.uid === el.dataset.handId));
    }
    if (el.dataset.hallId) {
      return buildCustomerPreviewHtml(state.hall.find(x => x.uid === el.dataset.hallId), 'hall');
    }
    if (el.dataset.resId) {
      return buildCustomerPreviewHtml(state.reservedCustomers.find(x => x.uid === el.dataset.resId), 'reserved');
    }
    if (el.dataset.restCus) {
      return buildCustomerPreviewHtml(state.ownedCustomers.find(x => x.uid === el.dataset.restCus), 'owned');
    }
    if (el.dataset.cwId) {
      return buildCookwarePreviewHtml(state.cookware.find(x => x.id === el.dataset.cwId), false);
    }
    if (el.dataset.ecwId) {
      return buildCookwarePreviewHtml(state.enemyCookware.find(x => x.id === el.dataset.ecwId), true);
    }
    if (el.id === 'btn-enemy-info') {
      return buildEnemyPreviewHtml();
    }
    if (el.dataset.selectMon) {
      return buildMonsterPreviewHtml(state.huntChoices.find(x => x.uid === el.dataset.selectMon));
    }
    return null;
  }

  window.hideCardPreview = function () {
    if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
    activePreviewEl = null;
    const p = getPreview();
    if (p) { p.classList.remove('show'); p.innerHTML = ''; }
  };

  function showCardPreview(el) {
    if (state.screen !== 'game' || (dragState && dragState.active)) return;
    if (!document.getElementById('modal-overlay').classList.contains('hidden')) return;
    if (document.getElementById('vn-overlay').classList.contains('show')) return;
    const html = resolvePreviewForElement(el);
    if (!html) return;
    const p = getPreview();
    p.innerHTML = html;
    p.classList.add('show');
    activePreviewEl = el;

    // Position smartly inside stage bounds
    const rect = toStageRect(el);
    const pw = 214;
    const ph = p.offsetHeight || 270;
    const isPortrait = orientation === 'portrait';

    let left, top;
    if (isPortrait) {
      left = Math.max(8, Math.min(STAGE_W - pw - 8, rect.left + rect.width / 2 - pw / 2));
      top = rect.top > ph + 16 ? rect.top - ph - 10 : rect.bottom + 10;
    } else if (el.dataset.handId) {
      // Hand cards: show cleanly centered above the card
      left = rect.left + rect.width / 2 - pw / 2;
      top = rect.top - ph - 22;
    } else if (rect.left + rect.width + pw + 20 <= STAGE_W) {
      // Show to the right of the tile
      left = rect.left + rect.width + 12;
      top = rect.top + rect.height / 2 - ph / 2;
    } else {
      // Show to the left of the tile
      left = rect.left - pw - 12;
      top = rect.top + rect.height / 2 - ph / 2;
    }
    left = Math.max(8, Math.min(STAGE_W - pw - 8, left));
    top = Math.max(8, Math.min(STAGE_H - ph - 8, top));
    p.style.left = `${left}px`;
    p.style.top = `${top}px`;
  }

  // ==================== DIRECT ACTIONS FOR DRAG-AND-DROP ====================
  function directStageIngredient(cardUid, cwId) {
    const card = state.hand.find(c => c.uid === cardUid && c.kind === 'ingredient');
    const cw = state.cookware.find(x => x.id === cwId);
    if (!card || !cw || cw.rested || cw.frozen > 0 || cw.dish) return false;
    if (cw.staged.length >= cw.cap) { showToast(`${cw.name} 已满！`, 'rose'); return false; }
    const cost = card.cost || 0;
    if (state.stamina < cost) { showToast(`精力不足！需要 ${cost}⚡`, 'rose'); return false; }
    state.selectedHandIds = [cardUid];
    stageSelectedToCookware(cwId);
    const cwEl = document.querySelector(`[data-cw-id="${cwId}"]`);
    if (cwEl) spawnFloatText(cwEl, `入锅 ${card.icon}`, 'amber');
    return true;
  }

  function directDiscardIngredient(cardUid) {
    const card = state.hand.find(c => c.uid === cardUid && c.kind === 'ingredient');
    if (!card) return false;
    const dropEl = document.getElementById('hs-discard-drop');
    state.selectedHandIds = [cardUid];
    discardSelectedForStamina();
    if (dropEl) spawnFloatText(dropEl, '+2⚡', 'amber');
    return true;
  }

  function directPlayAbility(cardUid) {
    const card = state.hand.find(c => c.uid === cardUid && c.kind === 'ability');
    if (!card) return false;
    if (state.stamina < (card.cost || 0)) { showToast(`需要 ${card.cost} 精力！`, 'rose'); return false; }
    state.selectedHandIds = [cardUid];
    spawnFloatText({ x: STAGE_W / 2, y: 200 }, `✨ ${card.name}`, 'amber');
    playSelectedAbility();
    return true;
  }

  function directServeRawIngredient(cardUid, targetUid, zone) {
    const card = state.hand.find(c => c.uid === cardUid && c.kind === 'ingredient');
    const target = zone === 'hall' ? state.hall.find(c => c.uid === targetUid) : state.reservedCustomers.find(c => c.uid === targetUid);
    if (!card || !target) return false;
    const el = document.querySelector(zone === 'hall' ? `[data-hall-id="${targetUid}"]` : `[data-res-id="${targetUid}"]`);
    const pos = el ? centerOfEl(el) : { x: STAGE_W / 2, y: 220 };
    const prevRem = remReqOf(target);
    const prevTraf = effTraffic(target);
    const prevDiscard = state.discard.length;
    state.selectedHandIds = [cardUid];
    state.selectedCustomerId = targetUid;
    state.selectedCustomerZone = zone;
    serveToSelected(null);
    if (state.discard.length <= prevDiscard) return false;
    if (card.rawPoison) spawnFloatText(pos, '☠️ 毒!', 'purple');
    else if (prevRem <= (card.baseVal || 0)) spawnFloatText(pos, `+${prevTraf} 客流!`, 'emerald');
    else spawnFloatText(pos, `美味 +${card.baseVal || 0}`, 'amber');
    return true;
  }

  function directServeCookedDish(cwId, targetUid, zone) {
    const cw = state.cookware.find(x => x.id === cwId && x.dish);
    const target = zone === 'hall' ? state.hall.find(c => c.uid === targetUid) : state.reservedCustomers.find(c => c.uid === targetUid);
    if (!cw || !target) return false;
    const el = document.querySelector(zone === 'hall' ? `[data-hall-id="${targetUid}"]` : `[data-res-id="${targetUid}"]`);
    const pos = el ? centerOfEl(el) : { x: STAGE_W / 2, y: 220 };
    const prevRem = remReqOf(target);
    const prevTraf = effTraffic(target);
    const dishVal = cw.dish.total;
    const dishPoison = cw.dish.isPoison;
    const prevDiscard = state.discard.length;
    state.selectedHandIds = [];
    state.selectedCustomerId = targetUid;
    state.selectedCustomerZone = zone;
    serveToSelected(cwId);
    if (state.discard.length <= prevDiscard) return false;
    if (dishPoison) spawnFloatText(pos, '☠️ 毒!', 'purple');
    else if (prevRem <= dishVal) spawnFloatText(pos, `+${prevTraf} 客流!`, 'emerald');
    else spawnFloatText(pos, `美味 +${dishVal}`, 'amber');
    return true;
  }

  function directReserveCustomer(hallUid) {
    const target = state.hall.find(c => c.uid === hallUid);
    if (!target) return false;
    if (state.reservedCustomers.length >= 3) { showToast('预约席已满（3/3）！', 'rose'); return false; }
    if (state.stamina < 1) { showToast('精力不足！预约需 1⚡', 'rose'); return false; }
    const tab = document.getElementById('tab-reserved');
    state.selectedCustomerZone = 'hall';
    state.selectedCustomerId = hallUid;
    reserveSelected();
    if (tab) spawnFloatText(tab, `📌 已预约`, 'amber');
    return true;
  }

  // ==================== DRAG TARGET HIGHLIGHTING & ARROW RENDER ====================
  function clearDropHighlights() {
    document.querySelectorAll('.drop-valid, .drop-valid-gold, .drop-valid-amber, .drop-hover').forEach(el => {
      el.classList.remove('drop-valid', 'drop-valid-gold', 'drop-valid-amber', 'drop-hover');
    });
    const cz = getCastZone();
    if (cz) cz.classList.remove('show', 'hot');
  }

  function markValidTargets(d) {
    clearDropHighlights();
    const valid = [];
    if (d.type === 'ingredient') {
      // Valid cookware
      state.cookware.forEach(cw => {
        if (!cw.rested && cw.frozen === 0 && !cw.dish && cw.staged.length < cw.cap) {
          const el = document.querySelector(`[data-cw-id="${cw.id}"]`);
          if (el) { el.classList.add('drop-valid-gold'); valid.push({ el, kind: 'cookware', cwId: cw.id }); }
        }
      });
      // Valid customers (hall + reserved)
      const card = state.hand.find(c => c.uid === d.uid);
      const addSat = card && !card.freeRawSatiety ? 1 : 0;
      document.querySelectorAll('[data-hall-id], [data-res-id]').forEach(el => {
        const uid = el.dataset.hallId || el.dataset.resId;
        const zone = el.dataset.hallId ? 'hall' : 'reserved';
        const c = zone === 'hall' ? state.hall.find(x => x.uid === uid) : state.reservedCustomers.find(x => x.uid === uid);
        if (c && (addSat === 0 || (c.eaten || 0) < c.satiety)) {
          el.classList.add('drop-valid');
          valid.push({ el, kind: 'customer', uid, zone });
        }
      });
      // Discard well
      const disc = document.getElementById('hs-discard-drop');
      if (disc) { disc.classList.add('drop-valid-amber'); valid.push({ el: disc, kind: 'discard' }); }
    } else if (d.type === 'dish') {
      document.querySelectorAll('[data-hall-id], [data-res-id]').forEach(el => {
        const uid = el.dataset.hallId || el.dataset.resId;
        const zone = el.dataset.hallId ? 'hall' : 'reserved';
        const c = zone === 'hall' ? state.hall.find(x => x.uid === uid) : state.reservedCustomers.find(x => x.uid === uid);
        if (c && (c.eaten || 0) < c.satiety) {
          el.classList.add('drop-valid');
          valid.push({ el, kind: 'customer', uid, zone });
        }
      });
    } else if (d.type === 'ability') {
      const cz = getCastZone();
      if (cz) cz.classList.add('show');
    } else if (d.type === 'customer') {
      const resTab = document.getElementById('tab-reserved');
      if (resTab && state.reservedCustomers.length < 3 && state.stamina >= 1) {
        resTab.classList.add('drop-valid');
        valid.push({ el: resTab, kind: 'reserve' });
      }
      const resPan = document.getElementById('panel-reserved');
      if (resPan && !resPan.classList.contains('hidden') && state.reservedCustomers.length < 3 && state.stamina >= 1) {
        resPan.classList.add('drop-valid-gold');
        valid.push({ el: resPan, kind: 'reserve' });
      }
    }
    d.validTargets = valid;
  }

  function findDropHit(clientX, clientY, d) {
    const stack = document.elementsFromPoint(clientX, clientY);
    for (const v of (d.validTargets || [])) {
      if (stack.includes(v.el)) return v;
    }
    return null;
  }

  function updateArrow(d, tone = 'gold') {
    const svg = getSvg();
    const line = document.getElementById('hs-arrow-line');
    const shadow = document.getElementById('hs-arrow-shadow');
    const reticle = document.getElementById('hs-arrow-reticle');
    svg.setAttribute('viewBox', `0 0 ${STAGE_W} ${STAGE_H}`);
    svg.classList.remove('tone-emerald', 'tone-crimson', 'tone-arcane');
    if (tone !== 'gold') svg.classList.add(`tone-${tone}`);
    svg.classList.add('active');

    const x1 = d.originX, y1 = d.originY;
    const x2 = d.curX, y2 = d.curY;
    const mx = (x1 + x2) / 2;
    const lift = Math.min(95, Math.hypot(x2 - x1, y2 - y1) * 0.25);
    const cy = Math.min(y1, y2) - lift;
    const path = `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    line.setAttribute('d', path);
    shadow.setAttribute('d', path);
    reticle.setAttribute('transform', `translate(${x2.toFixed(1)}, ${y2.toFixed(1)})`);
  }

  function hideArrow() {
    const svg = getSvg();
    if (svg) svg.classList.remove('active');
    clearDropHighlights();
  }

  // ==================== GLOBAL POINTER DELEGATION ====================
  function onPointerOver(e) {
    if (e.pointerType !== 'mouse') return;
    // 正在按住拖拽 / 横滑滚动手牌时不弹预览
    if (dragState) return;
    const target = e.target.closest('[data-hand-id], [data-hall-id], [data-res-id], [data-rest-cus], [data-cw-id], [data-ecw-id], #btn-enemy-info, [data-select-mon]');
    if (!target) return;
    if (activePreviewEl === target) return;
    showCardPreview(target);
  }

  function onPointerOut(e) {
    if (e.pointerType !== 'mouse') return;
    if (!activePreviewEl) return;
    const related = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-hand-id], [data-hall-id], [data-res-id], [data-rest-cus], [data-cw-id], [data-ecw-id], #btn-enemy-info, [data-select-mon]');
    if (related === activePreviewEl) return;
    hideCardPreview();
  }

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    if (state.screen !== 'game') return;

    const previewTarget = e.target.closest('[data-hand-id], [data-hall-id], [data-res-id], [data-rest-cus], [data-cw-id], [data-ecw-id], #btn-enemy-info, [data-select-mon]');
    // Touch/pen long-press preview
    longPressFired = false;
    if (previewTarget && e.pointerType !== 'mouse') {
      if (pressTimer) clearTimeout(pressTimer);
      pressTimer = setTimeout(() => {
        if (!dragState || !dragState.active) {
          longPressFired = true;
          showCardPreview(previewTarget);
        }
      }, LONG_PRESS_MS);
    }

    // Check if element is draggable for gameplay
    if (state.isEnemyActing || state.gameOver) return;
    if (!document.getElementById('modal-overlay').classList.contains('hidden')) return;
    if (document.getElementById('vn-overlay').classList.contains('show')) return;

    let d = null;
    const handEl = e.target.closest('[data-hand-id]');
    const cwEl = e.target.closest('[data-cw-id]');
    const hallEl = e.target.closest('[data-hall-id]');

    if (handEl) {
      const card = state.hand.find(x => x.uid === handEl.dataset.handId);
      if (card) {
        d = { type: card.kind === 'ability' ? 'ability' : 'ingredient', uid: card.uid, sourceEl: handEl };
      }
    } else if (cwEl) {
      const cw = state.cookware.find(x => x.id === cwEl.dataset.cwId);
      if (cw && cw.dish) {
        d = { type: 'dish', cwId: cw.id, sourceEl: cwEl };
      }
    } else if (hallEl) {
      d = { type: 'customer', uid: hallEl.dataset.hallId, sourceEl: hallEl };
    }

    if (!d) return;
    const origin = centerOfEl(d.sourceEl);
    dragState = {
      ...d,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: origin.x,
      originY: origin.y,
      curX: origin.x,
      curY: origin.y,
      active: false,
      validTargets: []
    };
  }

  function onPointerMove(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const dx = e.clientX - dragState.startClientX;
    const dy = e.clientY - dragState.startClientY;
    const dist = Math.hypot(dx, dy);
    if (!dragState.active) {
      // 手指一旦移动就取消长按预览，避免滑动看牌时误弹卡牌预览
      if (pressTimer && dist > 6) { clearTimeout(pressTimer); pressTimer = null; }
      if (dist < DRAG_THRESHOLD_PX) return;
      // 竖屏手牌（触屏/鼠标/笔统一）：横向主导 = 左右滑动看手牌，纵向主导 = 拖拽出牌
      const fromHand = dragState.type === 'ingredient' || dragState.type === 'ability';
      if (fromHand && orientation === 'portrait') {
        if (dragState.axisLocked === 'scroll') {
          // 触屏由浏览器原生滚动接管；鼠标/触控笔没有原生横滑，这里手动滚动托盘
          if (e.pointerType !== 'touch') {
            const tray = document.getElementById('hand-row');
            if (tray) tray.scrollLeft = dragState.scrollStartLeft - dx;
          }
          return;
        }
        if (Math.abs(dx) >= Math.abs(dy)) {
          dragState.axisLocked = 'scroll';
          dragState.scrollStartLeft = document.getElementById('hand-row')?.scrollLeft || 0;
          hideCardPreview();
          return;
        }
      }
      // Enter drag mode! Cancel any preview immediately
      hideCardPreview();
      dragState.active = true;
      dragState.sourceEl.classList.add('is-dragging');
      markValidTargets(dragState);
      SFX.click();
    }
    const p = clientToStage(e.clientX, e.clientY);
    dragState.curX = p.x;
    dragState.curY = p.y;

    document.querySelectorAll('.drop-hover').forEach(el => el.classList.remove('drop-hover'));
    const hit = findDropHit(e.clientX, e.clientY, dragState);
    let tone = dragState.type === 'ability' ? 'arcane' : (dragState.type === 'dish' ? 'emerald' : 'gold');
    if (hit) {
      hit.el.classList.add('drop-hover');
      if (hit.kind === 'customer') tone = 'emerald';
      else if (hit.kind === 'cookware' || hit.kind === 'reserve') tone = 'gold';
      else if (hit.kind === 'discard') tone = 'crimson';
    }
    if (dragState.type === 'ability') {
      const handTray = document.getElementById('hand-row');
      const handTop = handTray ? toStageRect(handTray).top : STAGE_H - 150;
      const cz = getCastZone();
      if (p.y < handTop - 16) {
        if (cz) cz.classList.add('hot');
        tone = 'gold';
      } else {
        if (cz) cz.classList.remove('hot');
      }
    }
    updateArrow(dragState, tone);
  }

  function onPointerUp(e) {
    // Always immediately hide preview on touch release!
    if (e.pointerType !== 'mouse') {
      if (longPressFired && (!dragState || !dragState.active)) lastLongPressAt = Date.now();
      longPressFired = false;
      hideCardPreview();
    }
    if (!dragState || e.pointerId !== dragState.pointerId) return;

    const d = dragState;
    dragState = null;

    if (!d.active) {
      // 横滑看牌的手势结束后抑制一次误触 click（避免松手瞬间选中卡牌）
      if (d.axisLocked === 'scroll') lastDragEndAt = Date.now();
      return;
    }
    lastDragEndAt = Date.now();
    if (d.sourceEl) d.sourceEl.classList.remove('is-dragging');
    const hit = findDropHit(e.clientX, e.clientY, d);
    const p = clientToStage(e.clientX, e.clientY);
    hideArrow();

    if (d.type === 'ingredient') {
      if (hit && hit.kind === 'customer') directServeRawIngredient(d.uid, hit.uid, hit.zone);
      else if (hit && hit.kind === 'cookware') directStageIngredient(d.uid, hit.cwId);
      else if (hit && hit.kind === 'discard') directDiscardIngredient(d.uid);
    } else if (d.type === 'dish') {
      if (hit && hit.kind === 'customer') directServeCookedDish(d.cwId, hit.uid, hit.zone);
    } else if (d.type === 'customer') {
      if (hit && hit.kind === 'reserve') directReserveCustomer(d.uid);
    } else if (d.type === 'ability') {
      const handTray = document.getElementById('hand-row');
      const handTop = handTray ? toStageRect(handTray).top : STAGE_H - 150;
      if (p.y < handTop - 16) directPlayAbility(d.uid);
    }
  }

  function onPointerCancel(e) {
    hideCardPreview();
    if (!dragState || (e && e.pointerId !== dragState.pointerId)) return;
    if (dragState.sourceEl) dragState.sourceEl.classList.remove('is-dragging');
    dragState = null;
    hideArrow();
  }

  // Suppress synthetic click immediately following a completed drag or touch long-press
  function onClickCapture(e) {
    if (Date.now() - lastDragEndAt < 180 || Date.now() - lastLongPressAt < 220) {
      e.stopPropagation();
      e.preventDefault();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    const stage = getStage();
    if (!stage) return;
    stage.addEventListener('pointerover', onPointerOver);
    stage.addEventListener('pointerout', onPointerOut);
    stage.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    stage.addEventListener('click', onClickCapture, true);

    // 竖屏鼠标：滚轮在托盘上滚动即可横向翻阅全部手牌
    const handTray = document.getElementById('hand-row');
    if (handTray) {
      handTray.addEventListener('wheel', (e) => {
        if (orientation !== 'portrait') return;
        if (handTray.scrollWidth <= handTray.clientWidth + 1) return;
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (!delta) return;
        handTray.scrollLeft += delta;
        e.preventDefault();
      }, { passive: false });
    }

    const discDrop = document.getElementById('hs-discard-drop');
    if (discDrop) discDrop.addEventListener('click', () => discardSelectedForStamina());
  });
})();
