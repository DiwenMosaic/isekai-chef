/**
 * 全局事件绑定、键盘快捷键与启动入口
 */
// ==================== EVENTS ====================
document.getElementById('btn-start-tutorial').addEventListener('click', () => startStage(1, true));
document.getElementById('btn-skip-tutorial').addEventListener('click', () => startStage(4, true));
document.getElementById('btn-home-rules').addEventListener('click', openRulesModal);
document.getElementById('btn-home-shop').addEventListener('click', () => { SFX.click(); openShopScreen({ nextStage: null }); });
document.getElementById('btn-open-rules').addEventListener('click', openRulesModal);
document.getElementById('btn-orient-landscape').addEventListener('click', () => { SFX.click(); setOrientation('landscape'); });
document.getElementById('btn-orient-portrait').addEventListener('click', () => { SFX.click(); setOrientation('portrait'); });
document.getElementById('btn-hud-orient').addEventListener('click', () => { SFX.click(); setOrientation(orientation === 'portrait' ? 'landscape' : 'portrait'); });
document.getElementById('btn-open-discard').addEventListener('click', () => { SFX.click(); openDiscardModal('player'); });
document.getElementById('btn-open-enemy-owned').addEventListener('click', () => { SFX.click(); openEnemyOwnedModal(); });
document.getElementById('btn-open-enemy-discard').addEventListener('click', () => { SFX.click(); openDiscardModal('enemy'); });
document.getElementById('btn-recipe-deck').addEventListener('click', () => { SFX.click(); if (window.clearTargeting) window.clearTargeting(); openRecipeDeckModal(); });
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
  if (window.clearTargeting) window.clearTargeting();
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

['hunting', 'owned', 'reserved'].forEach(t => {
  document.getElementById(`tab-${t}`).addEventListener('click', () => {
    state.activeMidTab = t;
    if (t === 'owned' && state.isScriptedTut && state.tutorialActive && state.coachIdx === 4) state.coachIdx = 5;
    if (t === 'hunting' && state.isHuntTut && state.huntCoachIdx === 0) state.huntCoachIdx = 1;
    SFX.click();
    render();
  });
});

document.getElementById('btn-refresh-hall').addEventListener('click', refreshHallPaid);
document.getElementById('btn-reserve-selected').addEventListener('click', reserveSelected);
document.getElementById('btn-reserve-blind').addEventListener('click', reserveBlind);
document.getElementById('btn-end-turn').addEventListener('click', endPlayerTurn);
document.getElementById('poke-skip').addEventListener('click', () => { state.skipEnemyAnim = true; });
document.getElementById('tut-skip-float').addEventListener('click', () => { state.tutorialActive = false; state.isHuntTut = false; updateCoach(); render(); });
window.addEventListener('resize', () => { fitGameStage(); if (state.screen === 'game') updateCoach(); });
window.addEventListener('orientationchange', () => { setTimeout(() => { fitGameStage(); if (state.screen === 'game') updateCoach(); }, 80); });

// Keyboard shortcuts (unified single-select targeting + Recipe Deck)
window.addEventListener('keydown', (e) => {
  if (state.screen !== 'game') return;
  const modalOpen = !document.getElementById('modal-overlay').classList.contains('hidden');
  if (e.key === 'Escape') {
    if (modalOpen) closeModal();
    else if (window.clearTargeting) window.clearTargeting();
    return;
  }
  if (modalOpen || state.gameOver) return;
  const k = e.key.toLowerCase();
  if (/^[1-9]$/.test(k)) {
    const c = state.hand[Number(k) - 1];
    if (!c) return;
    if (window.enterTargetingForCard) window.enterTargetingForCard(c.uid);
    return;
  }
  if (k === 'd') discardSelectedForStamina();
  else if (k === 'a') playSelectedAbility();
  else if (k === 'c') {
    const toCook = state.cookware.find(cw => !cw.rested && cw.frozen === 0 && !cw.dish && cw.staged.length > 0 && state.stamina >= cw.cost);
    if (toCook) cookInCookware(toCook.id);
  } else if (k === 's') serveToSelected(null);
  else if (k === 'r') { SFX.click(); openRecipeDeckModal(); }
  else if (k === 'h') { state.activeMidTab = state.activeMidTab === 'hunting' ? 'owned' : 'hunting'; render(); }
  else if (k === 'e') endPlayerTurn();
});

setOrientation(orientation);
renderHome();
