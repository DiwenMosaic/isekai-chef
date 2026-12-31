/**
 * 全局事件绑定、键盘快捷键与启动入口
 */
// ==================== EVENTS ====================
document.getElementById('btn-start-tutorial').addEventListener('click', () => startStage(1, true));
document.getElementById('btn-skip-tutorial').addEventListener('click', () => startStage(4, true));
document.getElementById('btn-home-rules').addEventListener('click', openRulesModal);
document.getElementById('btn-open-rules').addEventListener('click', openRulesModal);
document.getElementById('btn-orient-landscape').addEventListener('click', () => { SFX.click(); setOrientation('landscape'); });
document.getElementById('btn-orient-portrait').addEventListener('click', () => { SFX.click(); setOrientation('portrait'); });
document.getElementById('btn-hud-orient').addEventListener('click', () => { SFX.click(); setOrientation(orientation === 'portrait' ? 'landscape' : 'portrait'); });
document.getElementById('btn-open-discard').addEventListener('click', () => { SFX.click(); openDiscardModal('player'); });
document.getElementById('btn-open-enemy-owned').addEventListener('click', () => { SFX.click(); openEnemyOwnedModal(); });
document.getElementById('btn-open-enemy-discard').addEventListener('click', () => { SFX.click(); openDiscardModal('enemy'); });
document.getElementById('btn-open-log').addEventListener('click', openLogModal);
document.getElementById('btn-enemy-info').addEventListener('click', () => openEnemyIntroModal(state.enemy));
document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('modal-overlay').addEventListener('click', (e) => { if (e.target.id === 'modal-overlay') closeModal(); });
document.getElementById('detail-strip-close').addEventListener('click', () => { state.detailStripHtml = ''; render(); });

const toggleSound = () => {
  soundEnabled = !soundEnabled;
  document.getElementById('btn-toggle-sound').textContent = soundEnabled ? '🔊' : '🔇';
  document.getElementById('btn-home-sound').textContent = soundEnabled ? '🔊 音效：开' : '🔇 音效：关';
};
document.getElementById('btn-toggle-sound').addEventListener('click', toggleSound);
document.getElementById('btn-home-sound').addEventListener('click', toggleSound);
document.getElementById('btn-back-home').addEventListener('click', () => {
  if (window.hideCardPreview) window.hideCardPreview();
  document.getElementById('game-screen').classList.add('hidden');
  document.getElementById('home-screen').classList.remove('hidden');
});
document.getElementById('btn-tut-next').addEventListener('click', () => {
  const steps = TUTORIAL_STEPS[state.stage] || [];
  if (state.tutorialStep < steps.length - 1) state.tutorialStep++;
  else state.tutorialActive = false;
  render();
});
document.getElementById('btn-tut-dismiss').addEventListener('click', () => { state.tutorialActive = false; render(); });

['kitchen', 'hunting', 'owned', 'reserved'].forEach(t => {
  document.getElementById(`tab-${t}`).addEventListener('click', () => { state.activeMidTab = t; if (t === 'owned') advanceCoach(6); if (t === 'hunting' && state.isHuntTut && state.huntCoachIdx === 0) state.huntCoachIdx = 1; SFX.click(); render(); });
});

document.getElementById('btn-act-discard').addEventListener('click', discardSelectedForStamina);
document.getElementById('btn-act-ability').addEventListener('click', playSelectedAbility);
document.getElementById('btn-act-stage').addEventListener('click', () => {
  const openCw = state.cookware.find(cw => !cw.rested && cw.frozen === 0 && !cw.dish && cw.staged.length < cw.cap);
  if (openCw) stageSelectedToCookware(openCw.id);
  else showToast('无可用厨具！', 'rose');
});
document.getElementById('btn-act-serve').addEventListener('click', () => serveToSelected(null));
document.getElementById('btn-refresh-hall').addEventListener('click', refreshHallPaid);
document.getElementById('btn-reserve-selected').addEventListener('click', reserveSelected);
document.getElementById('btn-reserve-blind').addEventListener('click', reserveBlind);
document.getElementById('btn-end-turn').addEventListener('click', endPlayerTurn);
document.getElementById('poke-skip').addEventListener('click', () => { state.skipEnemyAnim = true; });
document.getElementById('tut-skip-float').addEventListener('click', () => { state.tutorialActive = false; state.isHuntTut = false; updateCoach(); render(); });
window.addEventListener('resize', () => { fitGameStage(); if (state.screen === 'game') updateCoach(); });
window.addEventListener('orientationchange', () => { setTimeout(() => { fitGameStage(); if (state.screen === 'game') updateCoach(); }, 80); });

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (state.screen !== 'game') return;
  const modalOpen = !document.getElementById('modal-overlay').classList.contains('hidden');
  if (e.key === 'Escape') {
    if (modalOpen) closeModal();
    else { state.selectedHandIds = []; state.selectedCustomerId = null; state.detailStripHtml = ''; render(); }
    return;
  }
  if (modalOpen || state.gameOver) return;
  const k = e.key.toLowerCase();
  if (/^[1-9]$/.test(k)) {
    const c = state.hand[Number(k) - 1];
    if (!c) return;
    SFX.click();
    if (c.kind === 'ability') state.selectedHandIds = state.selectedHandIds.includes(c.uid) ? [] : [c.uid];
    else {
      state.selectedHandIds = state.selectedHandIds.filter(id => state.hand.find(x => x.uid === id)?.kind === 'ingredient');
      state.selectedHandIds = state.selectedHandIds.includes(c.uid) ? state.selectedHandIds.filter(id => id !== c.uid) : [...state.selectedHandIds, c.uid];
    }
    if (state.selectedHandIds.includes(c.uid)) {
      showCardDetail(c);
    } else if (state.selectedHandIds.length > 0) {
      const lastCard = state.hand.find(x => x.uid === state.selectedHandIds[state.selectedHandIds.length - 1]);
      showCardDetail(lastCard);
    } else {
      state.detailStripHtml = '';
    }
    render(); return;
  }
  if (k === 'arrowright' || k === 'arrowleft') {
    if (!state.hall.length) return;
    const idx = state.selectedCustomerZone === 'hall' ? state.hall.findIndex(c => c.uid === state.selectedCustomerId) : -1;
    const next = state.hall[(idx + (k === 'arrowright' ? 1 : -1) + state.hall.length) % state.hall.length];
    state.selectedCustomerZone = 'hall'; state.selectedCustomerId = next.uid; showCustomerDetail(next); SFX.click(); render(); return;
  }
  if (k === 'd') discardSelectedForStamina();
  else if (k === 'a') playSelectedAbility();
  else if (k === 'c') {
    const openCw = state.cookware.find(cw => !cw.rested && cw.frozen === 0 && !cw.dish && cw.staged.length < cw.cap);
    if (getSelectedHand().some(c => c.kind === 'ingredient') && openCw) stageSelectedToCookware(openCw.id);
    else {
      const toCook = state.cookware.find(cw => !cw.rested && cw.frozen === 0 && !cw.dish && cw.staged.length > 0 && state.stamina >= cw.cost);
      if (toCook) cookInCookware(toCook.id);
    }
  } else if (k === 's') serveToSelected(null);
  else if (k === 'r') { if (state.selectedCustomerZone === 'hall' && state.selectedCustomerId) reserveSelected(); else reserveBlind(); }
  else if (k === 'h') { state.activeMidTab = state.activeMidTab === 'hunting' ? 'kitchen' : 'hunting'; render(); }
  else if (k === 'e') endPlayerTurn();
});

setOrientation(orientation);
renderHome();
