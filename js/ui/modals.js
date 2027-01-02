/**
 * 全部弹窗 UI（敌人介绍、魔物预览、已有顾客、厨具、规则、敌方顾客、弃牌堆、战报、选择器、结算）
 */
// ==================== MODALS ====================
let pendingConfirmResolve = null;
const openModal = (html) => {
  if (window.hideCardPreview) window.hideCardPreview();
  document.getElementById('modal-content').innerHTML = html;
  document.getElementById('modal-overlay').classList.remove('hidden');
};
const closeModal = () => {
  document.getElementById('modal-overlay').classList.add('hidden');
  // 右上角关闭确认框 / 点击遮罩时视为“不发动”，避免引擎等待的 Promise 永不结束
  if (pendingConfirmResolve) {
    const fn = pendingConfirmResolve;
    pendingConfirmResolve = null;
    fn(false);
  }
};

/** 可选的卡牌效果询问：返回 Promise<boolean>，由引擎的 resolver.confirm 调用 */
function openConfirmModal(title, desc) {
  return new Promise(resolve => {
    const finish = (val) => {
      if (pendingConfirmResolve === finish) pendingConfirmResolve = null;
      closeModal();
      resolve(val);
    };
    pendingConfirmResolve = finish;
    openModal(`
      <div class="pr-8">
        <h3 class="text-base font-bold text-amber-200">${title || '是否发动效果？'}</h3>
        <div class="mt-2 p-3 rounded-xl bg-black/30 border border-amber-200/15 text-xs text-amber-100/90 leading-relaxed">${desc ? fmtText(desc) : ''}</div>
        <div class="mt-4 flex gap-2 justify-end">
          <button id="mc-confirm-no" class="btn-slate rounded-xl px-4 py-2 text-xs">不发动</button>
          <button id="mc-confirm-yes" class="btn-gold rounded-xl px-4 py-2 text-xs">发动</button>
        </div>
      </div>
    `);
    document.getElementById('mc-confirm-yes').addEventListener('click', () => finish(true));
    document.getElementById('mc-confirm-no').addEventListener('click', () => finish(false));
  });
}

function openEnemyIntroModal(e) {
  openModal(`
    <div class="flex items-center gap-3">
      <div class="w-12 h-12 rounded-2xl bg-rose-950 border-2 border-rose-400/60 flex items-center justify-center text-3xl">${e.avatar}</div>
      <div>
        <div class="text-[11px] font-bold text-amber-300">第 ${e.stage} 关 · ${e.persona} · ${e.difficulty}</div>
        <h3 class="text-xl font-black text-amber-50">${e.name} · ${e.title}</h3>
      </div>
    </div>
    <div class="mt-3 p-3 rounded-xl bg-black/30 border border-amber-200/15 text-xs text-amber-100/90 leading-relaxed">
      <strong class="text-amber-300">来头：</strong>${e.origin}
    </div>
    <div class="mt-3 p-3 rounded-xl bg-rose-950/35 border border-rose-400/30 text-xs">
      <div class="font-bold text-rose-200">专属技能：${e.skill.name}（耗 ${e.skill.cost} 精力）</div>
      <div class="text-rose-100/90 mt-0.5">${fmtText(e.skill.desc)}</div>${fmtFlavor(e.flavorText)}
    </div>
    <div class="mt-4 flex justify-end">
      <button id="m-go" class="btn-gold rounded-xl px-5 py-2 text-xs">开战！</button>
    </div>
  `);
  document.getElementById('m-go').addEventListener('click', () => { SFX.click(); closeModal(); });
}

function openMonsterPreviewModal(m) {
  openModal(`
    <div class="flex items-center justify-between pr-8">
      <h3 class="text-lg font-bold text-rose-200">${m.icon} ${m.name}（Lv.${m.level}）</h3>
      <span class="text-xs px-2 py-0.5 rounded bg-rose-800 text-rose-100 font-bold">ATK ${m.atk} / HP ${m.hp}</span>
    </div>
    <div class="mt-3 p-3 rounded-xl bg-black/35 border border-rose-400/30 text-xs">
      <div class="text-amber-300 font-bold mb-1">战利品食材面板</div>
      <div class="text-slate-100">风味：<strong>${m.flavor}</strong> · 关键词：${(m.tags || []).join(' / ')}</div>
      <div class="text-amber-200 font-extrabold mt-0.5">美味值：${m.baseVal} + ${m.cookBonus}</div>
      <div class="text-slate-200 mt-1">${fmtText(m.effect || '无。')}</div>
    </div>
    <div class="mt-2.5 text-[11px] text-rose-200/80">
      每次消耗 <strong>${m.atk} 精力</strong>造成 1 点伤害；中途放弃将清空伤害并结束本回合。
    </div>
    <div class="mt-4 flex gap-2 justify-end">
      <button id="mp-cancel" class="btn-slate rounded-xl px-4 py-2 text-xs">返回重选</button>
      <button id="mp-start" class="btn-crimson rounded-xl px-5 py-2 text-xs">⚔️ 开始狩猎</button>
    </div>
  `);
  document.getElementById('mp-cancel').addEventListener('click', () => { SFX.click(); closeModal(); });
  document.getElementById('mp-start').addEventListener('click', () => {
    closeModal();
    startHuntMonster(m.uid);
  });
}

function openOwnedCustomerModal(c) {
  const canAct = !c.rested && !state.gameOver;
  const tutRestLock = state.isScriptedTut && state.tutorialActive && state.coachIdx === 5;
  openModal(`
    <div class="flex items-center justify-between pr-8">
      <h3 class="text-lg font-bold text-amber-200">${c.icon} ${c.name}</h3>
      <span class="text-xs px-2 py-0.5 rounded ${c.rested ? 'bg-stone-700 text-stone-300' : 'bg-emerald-700 text-white'}">${c.rested ? '休息中' : '准备就绪'}</span>
    </div>
    <div class="text-xs text-amber-100/80 mt-1">客流量 <strong>${c.traffic}</strong> · 饱腹上限 ${c.satiety} · 资金 ${(c.gold ?? 0)}</div>
    <div class="mt-3 p-3 rounded-xl bg-black/30 border border-cyan-400/20 text-xs text-slate-100 leading-relaxed">
      ${fmtText(c.effect || '无。')}
      ${fmtFlavor(c.flavorText)}
    </div>
    <div class="mt-4 flex flex-col gap-2">
      ${c.restSkill ? `
        <button id="oc-skill" class="btn-gold rounded-xl py-2 text-xs" ${(canAct && !tutRestLock) ? '' : 'disabled'}>
          ✨ 发动：${c.restSkill.label}
        </button>
      ` : ''}
      <button id="oc-sta" class="btn-emerald rounded-xl py-2 text-xs" ${canAct ? '' : 'disabled'}>
        ⚡ 休息：获得1精力
      </button>
    </div>
  `);
  const bSta = document.getElementById('oc-sta');
  if (bSta) bSta.addEventListener('click', async () => {
    if (c.rested) return;
    closeModal();
    await restOwnedCustomer(c.uid, false);
  });
  const bSk = document.getElementById('oc-skill');
  if (bSk && c.restSkill) bSk.addEventListener('click', async () => {
    if (c.rested || tutRestLock) return;
    closeModal();
    await restOwnedCustomer(c.uid, true);
  });
}

function openCookwareModal(cw, isEnemy = false) {
  const preview = cw.staged.length ? evaluateCookGroup(cw.staged, cw) : null;
  const matchingRecipes = !isEnemy && !cw.dish && cw.staged.length ? getMatchingRecipes(cw.staged, state.recipeDeck) : [];
  const upgradeRecipes = !isEnemy && cw.dish && !cw.dish.recipeId ? getMatchingRecipes(cw.dish.ingredients, state.recipeDeck) : [];
  const tutCookLock = !isEnemy && state.isScriptedTut && state.tutorialActive && state.coachIdx === 12;
  const hasActiveSkill = !isEnemy && (cw.effects || []).some(h => h.timing === 'cookwareSkill');

  openModal(`
    <div class="flex items-center justify-between pr-8">
      <h3 class="text-lg font-bold text-amber-200">${isEnemy ? '敌方 · ' : ''}${cw.icon} ${cw.name}</h3>
      <span class="text-xs px-2 py-0.5 rounded ${cw.dish ? 'bg-emerald-700 text-white' : 'bg-stone-800 text-amber-200'}">
        ${cw.frozen > 0 ? `❄️冻结 ${cw.frozen}` : cw.dish ? '已出锅' : cw.rested ? '休息中' : '就绪'}
      </span>
    </div>
    <div class="text-xs text-amber-100/75 mt-1">烹饪耗 <strong>${cw.cost} 精力</strong> · 容量 ${cw.cap} · 加成 +${cw.cookBonus}</div>
    <div class="text-xs text-amber-200/90 mt-1 p-2 rounded-lg bg-black/25 border border-amber-200/10">${cw.skillDesc}</div>

    <div class="mt-3">
      ${cw.dish ? `
        <div class="p-3 rounded-xl bg-emerald-950/60 border border-emerald-400/50">
          <div class="font-bold text-emerald-200">${cw.dish.name}</div>
          <div class="text-sm font-black text-amber-200 mt-0.5">最终美味：${cw.dish.total}${cw.dish.isPoison ? ' ⚠️毒' : ''}</div>
          <div class="flex flex-wrap gap-1 mt-1.5">
            ${cw.dish.ingredients.map(i => `<span class="text-[11px] px-1.5 py-0.5 rounded bg-amber-100 text-stone-900">${i.icon}${i.name}</span>`).join('')}
          </div>
        </div>
      ` : cw.staged.length ? `
        <div class="p-3 rounded-xl bg-black/30 border border-amber-300/20">
          <div class="text-[11px] text-amber-200/80 mb-1.5">锅内食材 ${cw.staged.length}/${cw.cap}</div>
          <div class="flex flex-wrap gap-1.5">
            ${cw.staged.map(i => `<span class="text-xs px-2 py-0.5 rounded bg-amber-100 text-stone-900 font-semibold">${i.icon}${i.name}</span>`).join('')}
          </div>
          <div class="text-xs font-bold text-amber-300 mt-2">普通烹饪预估：${preview.name} · 美味 ${preview.total}${preview.isPoison ? ' ⚠️毒' : ''}</div>
        </div>
      ` : `<div class="p-4 text-center rounded-xl border border-dashed border-stone-600 text-xs text-stone-400">锅内为空</div>`}
    </div>

    ${isEnemy ? '' : `
      <div class="mt-4 flex flex-wrap gap-2">
        ${(matchingRecipes.length || upgradeRecipes.length) ? `
          <button id="mcw-recipe" class="w-full btn-gold rounded-xl py-2 text-xs">
            📖 打开菜谱卡组融合 · 可选 ${(matchingRecipes.length || upgradeRecipes.length)} 种菜肴
          </button>
        ` : ''}
        ${cw.dish ? `
          <div class="w-full text-center text-[11px] text-emerald-200/90">关闭后点击或拖动该厨具至顾客上菜</div>
        ` : `
          <button id="mcw-cook" class="flex-1 btn-emerald rounded-xl py-2 text-xs" ${(tutCookLock || cw.frozen > 0 || cw.rested || !cw.staged.length || state.stamina < cw.cost) ? 'disabled' : ''}>
            🔥 普通烹饪 ${cw.cost}⚡
          </button>
          ${cw.staged.length ? `<button id="mcw-undo" class="btn-slate rounded-xl px-3 py-2 text-xs" ${tutCookLock ? 'disabled' : ''}>取回</button>` : ''}
          ${hasActiveSkill && !cw.rested && cw.frozen === 0 ? `
            <button id="mcw-skill" class="w-full btn-slate rounded-xl py-1.5 text-xs text-amber-200 border-amber-300/30" ${tutCookLock ? 'disabled' : ''}>
              发动厨具技能：${cw.skillDesc || '厨具技能'}
            </button>
          ` : ''}
        `}
      </div>
    `}
  `);

  if (isEnemy) return;
  const bRec = document.getElementById('mcw-recipe');
  if (bRec) bRec.addEventListener('click', () => { SFX.click(); openRecipeDeckModal(); });
  const bCook = document.getElementById('mcw-cook');
  if (bCook) bCook.addEventListener('click', () => { closeModal(); cookInCookware(cw.id); });
  const bUndo = document.getElementById('mcw-undo');
  if (bUndo) bUndo.addEventListener('click', () => { closeModal(); returnStaged(cw.id); });
  const bSkill = document.getElementById('mcw-skill');
  if (bSkill) bSkill.addEventListener('click', () => useCookwareSkill(cw.id));
}

function openRecipeDeckModal() {
  const options = getActivatableRecipeOptions('player');
  const totalLeft = state.recipeDeck.length;
  const tutLockRecipe = state.isScriptedTut && state.tutorialActive && state.coachIdx === 12;

  const cardsHtml = RECIPES.map(r => {
    const left = state.recipeDeck.filter(rc => rc.id === r.id).length;
    const matchOpts = options.filter(o => o.recipe.id === r.id);
    const isReady = matchOpts.length > 0 && left > 0;
    return `
      <div class="recipe-deck-card ${isReady ? 'is-ready' : ''} ${left === 0 ? 'is-empty' : ''}">
        <div class="flex items-center justify-between gap-1">
          <strong class="text-sm text-amber-100">${r.icon} ${r.name}</strong>
          <span class="text-[10px] px-1.5 py-0.5 rounded-full bg-black/35 border border-amber-300/35 font-black">×${left}/${r.maxCopies || 2}</span>
        </div>
        <div class="text-[11px] text-amber-200/90">材料：${r.req}</div>
        <div class="text-[11px] text-slate-100/90 leading-snug">${r.bonus}</div>
        ${isReady ? `
          <div class="flex flex-col gap-1 mt-1">
            ${matchOpts.map((opt, idx) => `
              <button data-fuse-recipe="${r.id}" data-fuse-cw="${opt.cw.id}" class="btn-gold rounded-lg py-1.5 px-2 text-[11px] font-black" ${opt.canAfford ? '' : 'disabled'}>
                ✨ ${opt.cw.icon}${opt.cw.name} · ${opt.mode === 'upgrade' ? '升级融合 0⚡' : `融合烹饪 ${opt.staminaCost}⚡`}
              </button>
            `).join('')}
          </div>
        ` : `<div class="text-[10px] text-amber-100/50 mt-auto pt-1">${left === 0 ? '已全部消耗' : '未满足锅内材料'}</div>`}
      </div>
    `;
  }).join('');

  openModal(`
    <div class="flex items-center justify-between pr-8 mb-1">
      <h3 class="text-lg font-bold text-amber-200">📖 菜谱卡组</h3>
      <span class="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-300/40 text-amber-200 font-bold">剩余 ${totalLeft} 张</span>
    </div>
    <div class="text-[11px] text-amber-100/75 mb-3">同名菜肴卡携带上限 2 张。锅内凑齐材料后点击对应菜肴卡融合烹饪，消耗的菜肴卡进入弃牌堆。</div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">${cardsHtml}</div>
  `);

  document.querySelectorAll('[data-fuse-recipe]').forEach(btn => {
    btn.addEventListener('click', () => {
      const rid = btn.dataset.fuseRecipe;
      const cwId = btn.dataset.fuseCw;
      if (tutLockRecipe && rid !== 'dish_moon_scallion_meat') {
        showToast('教学期间请选择《月光葱爆肉》。', 'amber');
        return;
      }
      closeModal();
      cookWithRecipe(cwId, rid);
    });
  });
  requestAnimationFrame(updateCoach);
}

function openRulesModal() {
  openModal(`
    <h3 class="text-lg font-bold text-amber-200 mb-2">📖 规则与食谱速查</h3>
    <div class="space-y-2 text-xs text-amber-100/85 leading-relaxed">
      <div class="p-2.5 rounded-xl bg-black/25 border border-amber-200/15">
        <strong>胜负：</strong>与对手同桌抢客，率先达到 <strong>40 客流量</strong> 者胜。
      </div>
      <div class="p-2.5 rounded-xl bg-black/25 border border-amber-200/15">
        <strong>精力与操作：</strong>每回合精力归零并抽 2 牌。点击或拖动手牌即可瞄准目标：连向顾客生吃上菜、连向厨具入锅、连向弃牌槽 +2⚡、向上拖出施放能力卡。
      </div>
      <div class="p-2.5 rounded-xl bg-black/25 border border-amber-200/15">
        <strong>采购与构筑：</strong>通关后用金币在「采购」页升级厨具、食材、能力卡与菜肴卡。厨具最多装备 3 件；主卡组最多 10 张（同名≤3）；菜谱卡组最多 10 张（同名≤2）。
      </div>
      <div class="p-2.5 rounded-xl bg-black/25 border border-amber-200/15">
        <strong>菜谱卡组：</strong>同名菜肴卡携带上限 2 张。锅内凑齐材料后，菜谱卡组会亮起金光，选择对应菜肴卡即可融合获得额外加成，并将该卡送入弃牌堆。
      </div>
      <div class="p-2.5 rounded-xl bg-black/25 border border-amber-200/15">
        <strong>饱腹圆圈：</strong>每吃 1 道菜填满 1 圈并减美味要求；全满不可再吃，回合结束未满足则清零。
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        ${RECIPES.map(r => `<div class="p-2 rounded-lg bg-emerald-950/40 border border-emerald-400/25"><strong>${r.icon}《${r.name}》</strong> ${r.req}<br/><span class="text-amber-200/80">${r.bonus}</span></div>`).join('')}
      </div>
    </div>
  `);
}

function openEnemyOwnedModal() {
  const list = state.enemyOwnedCustomers || [];
  const baseTraf = list.reduce((s, c) => s + (c.traffic || 0), 0);
  openModal(`
    <div class="flex items-center justify-between pr-8 mb-2.5">
      <h3 class="text-base font-bold text-rose-200">👑 ${state.enemy.name} 已拥有的顾客（${list.length}位）</h3>
    </div>
    <div class="text-xs text-amber-100/80 mb-3">
      顾客客流总计 <strong class="text-rose-300">${baseTraf}</strong>${state.enemyBonusTraffic ? ` · 额外加成 <strong class="text-amber-300">+${state.enemyBonusTraffic}</strong>` : ''} · 总客流 <strong class="text-rose-200">${state.enemyTraffic}</strong>
    </div>
    ${list.length
      ? `<div class="grid grid-cols-2 gap-2 max-h-[380px] overflow-y-auto scroll-thin pr-1">
          ${list.map(c => `
            <div class="rounded-xl p-2.5 border ${c.rested ? 'opacity-70 bg-stone-800/80 border-stone-600' : 'bg-rose-950/45 border-rose-400/40'} text-xs">
              <div class="flex items-center justify-between gap-1">
                <span class="flex items-center gap-1.5 min-w-0">
                  <span class="text-2xl leading-none shrink-0">${c.icon || '👤'}</span>
                  <strong class="text-amber-100 truncate">${c.name || ''}</strong>
                </span>
                <span class="text-[10px] px-1.5 py-0.5 rounded bg-rose-700 text-white font-black shrink-0">+${c.traffic || 0}</span>
              </div>
              <div class="flex items-center justify-between text-[10px] mt-1.5 ${c.rested ? 'text-stone-400' : 'text-emerald-200/90'}">
                <span>${c.rested ? '休息中' : '就绪'}</span>
                <span>饱腹 ${c.satiety || 0} · 💰${c.gold ?? 0}</span>
              </div>
              ${c.effect && c.effect !== '无。' ? `<div class="text-[11px] text-slate-100/90 mt-1 leading-snug">${fmtText(c.effect)}</div>` : ''}
              ${c.flavorText ? fmtFlavor(c.flavorText) : ''}
            </div>
          `).join('')}
        </div>`
      : `<div class="p-6 text-center rounded-xl border border-dashed border-stone-600 text-xs text-stone-400">敌方尚未获得任何顾客</div>`}
  `);
}

function openDiscardModal(side = 'player') {
  const list = side === 'enemy' ? state.enemyDiscard : state.discard;
  const ordered = list.slice().reverse();
  const renderCard = (c) => {
    if (!c) return '';
    if (c.isRecipeCard) {
      return `<div class="rounded-xl p-2.5 bg-amber-900/45 border border-amber-300/60 text-xs">
        <div class="flex items-center justify-between gap-1">
          <strong class="text-amber-100 truncate">${c.icon || '📖'} 《${c.name || ''}》</strong>
          <span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-200 font-bold shrink-0">菜肴卡</span>
        </div>
        <div class="text-[10px] text-amber-200/80 mt-0.5">材料：${c.req || ''}</div>
        <div class="text-[11px] text-slate-100/90 mt-1 leading-snug">${c.bonus || c.effect || ''}</div>
      </div>`;
    }
    if (c.kind === 'ability') {
      return `<div class="rounded-xl p-2.5 bg-teal-950/60 border border-teal-400/40 text-xs">
        <div class="flex items-center justify-between gap-1">
          <strong class="text-teal-100 truncate">${c.icon || '✨'} ${c.name || ''}</strong>
          <span class="text-[10px] px-1.5 py-0.5 rounded bg-sky-900 text-sky-200 font-bold shrink-0">⚡${c.cost || 0}</span>
        </div>
        <div class="text-[10px] text-teal-200/80 mt-0.5">能力卡</div>
        <div class="text-[11px] text-slate-100/90 mt-1 leading-snug">${fmtText(c.effect || '无。')}</div>
      </div>`;
    }
    const costLabel = c.costType === 'discard' ? '弃1牌' : `⚡${c.cost || 0}`;
    const base = c.baseVal ?? 0;
    const bonus = c.cookBonus ?? 0;
    return `<div class="rounded-xl p-2.5 ${c.isLoot ? 'bg-rose-950/55 border-rose-400/45' : 'bg-amber-950/45 border-amber-300/35'} border text-xs">
      <div class="flex items-center justify-between gap-1">
        <strong class="text-amber-100 truncate">${c.icon || '🍲'} ${c.name || ''}</strong>
        <span class="text-[10px] px-1.5 py-0.5 rounded ${c.isLoot ? 'bg-rose-800 text-rose-100' : 'bg-amber-500/25 text-amber-200'} font-bold shrink-0">${costLabel}</span>
      </div>
      <div class="text-[10px] text-amber-200/85 mt-0.5">${c.flavor ? `${c.flavor} · ` : ''}美味 <strong>${base}+${bonus}</strong>${c.isLoot ? ' · 战利品' : ''}</div>
      <div class="text-[11px] text-slate-100/90 mt-1 leading-snug">${fmtText(c.effect || '无。')}</div>
    </div>`;
  };
  openModal(`
    <div class="flex items-center justify-between pr-8 mb-2.5">
      <h3 class="text-base font-bold text-amber-200">🗑️ 弃牌堆</h3>
    </div>
    <div class="grid grid-cols-2 gap-1.5 mb-3 bg-slate-950/70 p-1 rounded-xl border border-amber-300/25">
      <button id="disc-tab-player" class="rounded-lg py-1.5 text-xs font-bold ${side === 'player' ? 'bg-emerald-600 text-white' : 'text-amber-100/75 hover:bg-stone-800'}">我方弃牌堆 (${state.discard.length})</button>
      <button id="disc-tab-enemy" class="rounded-lg py-1.5 text-xs font-bold ${side === 'enemy' ? 'bg-rose-600 text-white' : 'text-amber-100/75 hover:bg-stone-800'}">敌方弃牌堆 (${state.enemyDiscard.length})</button>
    </div>
    <div class="text-[10px] text-amber-100/60 mb-2">按最新弃置/使用顺序排列</div>
    ${ordered.length
      ? `<div class="grid grid-cols-2 gap-2 max-h-[380px] overflow-y-auto scroll-thin pr-1">${ordered.map(renderCard).join('')}</div>`
      : `<div class="p-6 text-center rounded-xl border border-dashed border-stone-600 text-xs text-stone-400">${side === 'enemy' ? '敌方' : '我方'}弃牌堆为空</div>`}
  `);
  document.getElementById('disc-tab-player').addEventListener('click', () => { SFX.click(); openDiscardModal('player'); });
  document.getElementById('disc-tab-enemy').addEventListener('click', () => { SFX.click(); openDiscardModal('enemy'); });
}

function openLogModal() {
  openModal(`
    <h3 class="text-lg font-bold text-amber-200 mb-2">📜 战报</h3>
    <div class="space-y-1 max-h-[60vh] overflow-y-auto scroll-thin text-[11px]">
      ${state.logs.map(l => `<div class="px-2.5 py-1.5 rounded border ${l.type === 'enemy' ? 'bg-rose-950/40 border-rose-500/25 text-rose-200' : 'bg-stone-900/60 border-stone-700 text-amber-100/85'}"><strong class="text-amber-300 mr-1">T${l.turn}</strong>${l.msg}</div>`).join('')}
    </div>
  `);
}

function openCardPickerModal(title, cards, onPick) {
  openModal(`
    <h3 class="text-base font-bold text-amber-200 mb-2.5">${title}</h3>
    <div class="grid grid-cols-2 gap-2">
      ${cards.map((c, i) => `<button data-pick="${i}" class="parchment-card rounded-xl p-2.5 text-left text-xs"><strong>${c.icon} ${c.name}</strong><div class="text-[11px] text-amber-900 font-bold">美味 ${c.baseVal}+${c.cookBonus} · ${c.costType === 'discard' ? '弃1牌' : `⚡${c.cost || 0}`}</div><div class="text-[10px] text-stone-700">${fmtText(c.effect || '无。')}</div></button>`).join('')}
    </div>
  `);
  document.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => { closeModal(); onPick(cards[Number(b.dataset.pick)]); }));
}

function openCustomerPickerModal(title, list, onPick) {
  openModal(`
    <h3 class="text-base font-bold text-amber-200 mb-2.5">${title}</h3>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
      ${list.map((c, i) => `<button data-cpick="${i}" class="cus-tile rounded-xl p-2.5 text-left text-xs"><strong>${c.icon} ${c.name}</strong><div class="text-[11px]">客流 ${c.traffic} · 要求 ${c.req} · 饱腹 ${c.satiety}</div><div class="text-[10px] text-stone-700 mt-0.5">${fmtText(c.effect || '无。')}</div></button>`).join('')}
    </div>
  `);
  document.querySelectorAll('[data-cpick]').forEach(b => b.addEventListener('click', () => { closeModal(); onPick(list[Number(b.dataset.cpick)]); }));
}

function openEndModal(won) {
  openModal(`
    <div class="text-center py-3">
      <div class="text-4xl mb-2">${won ? '🏆' : '💔'}</div>
      <h3 class="text-2xl font-black ${won ? 'text-amber-300' : 'text-rose-300'}">${won ? (state.stage < 5 ? `击败 ${state.enemy.name}！` : '登顶年度特级厨师！') : '挑战落败…'}</h3>
      <div class="text-xs text-amber-100/80 mt-2">我方 ${state.playerTraffic} vs 敌方 ${state.enemyTraffic}（${state.turn} 回合）</div>
      <div class="mt-4 flex flex-wrap justify-center gap-2">
        ${won ? `<button id="end-shop" class="btn-gold rounded-xl px-4 py-2 text-xs">🛒 前往采购${state.stage < 5 ? ` · 准备第 ${state.stage + 1} 关` : ''}</button>` : ''}
        <button id="end-retry" class="btn-slate rounded-xl px-4 py-2 text-xs">重玩</button>
        <button id="end-home" class="btn-slate rounded-xl px-4 py-2 text-xs">主页</button>
      </div>
    </div>
  `);
  const shopBtn = document.getElementById('end-shop');
  if (shopBtn) shopBtn.addEventListener('click', () => {
    closeModal();
    openShopScreen({ nextStage: state.stage < 5 ? state.stage + 1 : null });
  });
  document.getElementById('end-retry').addEventListener('click', () => { closeModal(); startStage(state.stage, false); });
  document.getElementById('end-home').addEventListener('click', () => {
    closeModal();
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('home-screen').classList.remove('hidden');
  });
}

