/**
 * AVG 对话窗、回合闪光、宝可梦式提示条与聚光灯引导引擎
 */
function playVN(lines) {
  return new Promise(resolve => {
    if (!lines || !lines.length) { resolve(); return; }
    const overlay = document.getElementById('vn-overlay');
    const plate = document.getElementById('vn-plate');
    const avatar = document.getElementById('vn-avatar');
    const row = document.getElementById('vn-row');
    const textEl = document.getElementById('vn-text');
    const skipBtn = document.getElementById('vn-skip');
    let idx = 0;

    const showLine = () => {
      const line = lines[idx];
      const isPlayer = line.side === 'player';
      plate.textContent = line.name;
      plate.className = `vn-plate ${isPlayer ? 'player' : 'enemy'}`;
      avatar.textContent = line.avatar;
      avatar.className = `vn-portrait ${isPlayer ? 'player' : 'enemy'}`;
      row.className = `flex items-center gap-3.5 ${isPlayer ? 'flex-row-reverse text-right' : ''}`;
      textEl.textContent = line.text;
      document.querySelectorAll('.vn-highlight').forEach(el => el.classList.remove('vn-highlight'));
      let hasBottomTarget = false;
      if (line.highlight) {
        const sels = Array.isArray(line.highlight) ? line.highlight : [line.highlight];
        sels.forEach(s => document.querySelectorAll(s).forEach(el => {
          el.classList.add('vn-highlight');
          if (s.includes('hand-row') || toStageRect(el).bottom > STAGE_H * 0.68) {
            hasBottomTarget = true;
          }
        }));
      }
      overlay.classList.toggle('vn-top', hasBottomTarget);
      SFX.click();
    };

    const finish = () => {
      document.querySelectorAll('.vn-highlight').forEach(el => el.classList.remove('vn-highlight'));
      overlay.classList.remove('show', 'vn-top');
      overlay.removeEventListener('click', onNext);
      skipBtn.removeEventListener('click', onSkip);
      resolve();
    };
    const onNext = () => {
      idx++;
      if (idx >= lines.length) finish();
      else showLine();
    };
    const onSkip = (e) => { e.stopPropagation(); finish(); };

    overlay.addEventListener('click', onNext);
    skipBtn.addEventListener('click', onSkip);
    overlay.classList.add('show');
    showLine();
    // Temporarily hide coach mask while VN box is open
    document.getElementById('tut-mask').classList.remove('show');
    document.getElementById('tut-bubble').classList.remove('show');
    document.getElementById('tut-skip-float').classList.remove('show');
  });
}

let flashTimer = null;
function showDuelFlash(text, tone = 'cyan') {
  const wrap = document.getElementById('duel-flash');
  const bar = document.getElementById('duel-flash-bar');
  const styles = {
    cyan: 'bg-gradient-to-r from-transparent via-cyan-700/95 to-transparent text-cyan-50 border-y-2 border-cyan-300',
    rose: 'bg-gradient-to-r from-transparent via-rose-700/95 to-transparent text-rose-50 border-y-2 border-rose-300',
    gold: 'bg-gradient-to-r from-transparent via-amber-600/95 to-transparent text-amber-50 border-y-2 border-yellow-300'
  };
  bar.className = `duel-flash-bar ${styles[tone] || styles.cyan}`;
  bar.textContent = text;
  wrap.classList.add('show');
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => wrap.classList.remove('show'), 780);
}


function sleepMs(ms) {
  return new Promise(res => setTimeout(res, state.skipEnemyAnim ? 30 : ms));
}
async function pokeSay(text, ms = 680) {
  const box = document.getElementById('poke-banner');
  document.getElementById('poke-avatar').textContent = state.enemy.avatar;
  document.getElementById('poke-text').textContent = text;
  box.classList.add('show');
  state.enemyLastAction = text;
  addLog(`[敌方] ${text}`, 'enemy');
  render();
  await sleepMs(ms);
}
function hidePoke() {
  document.getElementById('poke-banner').classList.remove('show');
}


function clearSpotlights() {
  document.querySelectorAll('.tut-spotlight-target').forEach(el => el.classList.remove('tut-spotlight-target'));
}

function updateCoach() {
  const mask = document.getElementById('tut-mask');
  const bubble = document.getElementById('tut-bubble');
  const skipBtn = document.getElementById('tut-skip-float');
  clearSpotlights();

  const HUNT_COACH_STEPS = [
    { sel: '#tab-hunting', msg: '狩猎引导 1/5：点击【🏹 狩猎】标签页进入狩猎场！' },
    { sel: '[data-hunt-lv="1"]', msg: '狩猎引导 2/5：点击【Lv.1 荒原】随机遭遇野生魔物！' },
    { sel: '[data-select-mon="tut_hunt_slime"]', msg: '狩猎引导 3/5：点击【蜜糖史莱姆】预览它的战利品食材数值！' },
    { sel: '#btn-strike-mon', msg: '狩猎引导 4/5：花 1⚡ 攻击第 1 次（伤害 1/2）！' },
    { sel: '#btn-strike-mon', msg: '狩猎引导 5/5：再花 1⚡ 击杀【蜜糖史莱姆】，捕获 0费极品食材！' }
  ];
  const modalOpen = !document.getElementById('modal-overlay').classList.contains('hidden');
  const useHunt = state.isHuntTut && state.tutorialActive;
  const useStage1 = state.isScriptedTut && state.tutorialActive;
  if ((!useStage1 && !useHunt) || state.isEnemyActing || state.gameOver || modalOpen) {
    mask.classList.remove('show');
    bubble.classList.remove('show');
    skipBtn.classList.remove('show');
    // Highlight key button inside modal during rest or recipe fusion step
    if (modalOpen) {
      if (state.isScriptedTut && state.tutorialActive) {
        if (state.coachIdx === 5) {
          const b = document.getElementById('oc-sta');
          if (b) b.classList.add('tut-spotlight-target');
        } else if (state.coachIdx === 12) {
          const b = document.querySelector('[data-fuse-recipe="dish_moon_scallion_meat"]') || document.getElementById('mcw-recipe') || document.getElementById('mcw-cook');
          if (b) b.classList.add('tut-spotlight-target');
        }
      }
      if (useHunt && state.huntCoachIdx === 3) {
        const b = document.getElementById('mp-start');
        if (b) b.classList.add('tut-spotlight-target');
      }
    }
    return;
  }

  const step = useHunt ? HUNT_COACH_STEPS[state.huntCoachIdx] : COACH_STEPS[state.coachIdx];
  if (step && (step.sel.includes('data-cw-id') || step.sel.includes('btn-recipe-deck')) && state.activeMidTab !== 'kitchen') {
    state.activeMidTab = 'kitchen';
    renderMidPanels();
    // 重绘面板会替换 DOM 节点，必须重建点击瞄准的可落点引用
    if (window.syncTargetingUI) window.syncTargetingUI();
  } else if (step && step.sel.includes('data-res-id') && state.activeMidTab !== 'reserved') {
    state.activeMidTab = 'reserved';
    renderMidPanels();
    if (window.syncTargetingUI) window.syncTargetingUI();
  }
  if (!step) {
    mask.classList.remove('show');
    bubble.classList.remove('show');
    skipBtn.classList.remove('show');
    return;
  }
  const el = document.querySelector(step.sel);
  if (!el) {
    mask.classList.remove('show');
    bubble.classList.remove('show');
    skipBtn.classList.remove('show');
    return;
  }

  mask.classList.add('show');
  skipBtn.classList.add('show');
  el.classList.add('tut-spotlight-target');
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });

  // Position floating bubble cleanly near target element in stage-local 960x640 coordinates
  bubble.textContent = step.msg;
  bubble.classList.add('show');
  const rect = toStageRect(el);
  const bw = orientation === 'portrait' ? 260 : 290;
  let left = rect.left + rect.width / 2 - bw / 2;
  left = Math.max(12, Math.min(STAGE_W - bw - 12, left));
  const spaceAbove = rect.top;
  let top = spaceAbove > 110 ? rect.top - 76 : rect.bottom + 12;
  top = Math.max(12, Math.min(STAGE_H - 92, top));
  bubble.style.left = `${left}px`;
  bubble.style.top = `${top}px`;
}

function advanceCoach(expectedIdx) {
  if (!state.isScriptedTut || !state.tutorialActive) return;
  if (state.coachIdx === expectedIdx) {
    state.coachIdx++;
  }
}

