/**
 * 狩猎系统（第 3 关起解锁）
 */
// ==================== HUNTING ====================
function enterHuntLv(lv) {
  if (!state.huntingUnlocked) return;
  state.inHunting = true; state.huntLevel = lv;
  if (state.isHuntTut && lv === 1 && state.huntCoachIdx === 1) {
    const slime = { ...MONSTER_POOLS[1][0], uid: 'tut_hunt_slime', dmg: 0 };
    const others = shuffle(MONSTER_POOLS[1].slice(1)).slice(0, 2).map(m => ({ ...m, uid: nextUid('mon'), dmg: 0 }));
    state.huntChoices = [slime, ...others];
    state.huntCoachIdx = 2;
  } else {
    state.huntChoices = shuffle(MONSTER_POOLS[lv]).slice(0, 3).map(m => ({ ...m, uid: nextUid('mon'), dmg: 0 }));
  }
  state.activeHuntMonster = null;
  SFX.click();
  render();
}

function damageMonster(amt) {
  const m = state.activeHuntMonster;
  if (!m) return;
  m.dmg += amt; SFX.hit();
  if (m.dmg >= m.hp) {
    state.hand.push({ ...m, uid: nextUid('loot'), kind: 'ingredient', cost: 0, costType: 'stamina', isLoot: true });
    state.activeHuntMonster = null; state.huntChoices = [];
    SFX.huntWin();
    showToast(`🏆 讨伐成功！获得【${m.name}】！`, 'emerald');
    if (state.isHuntTut) {
      state.isHuntTut = false;
      state.tutorialActive = false;
      updateCoach();
      playVN([
        { side: 'enemy', name: '蕾娜 · 绯红林地猎手厨娘', avatar: '🏹', text: '“漂亮！捕获的魔物已经变成 0 费极品食材飞进你的手牌了！”' },
        { side: 'enemy', name: '蕾娜 · 绯红林地猎手厨娘', avatar: '🏹', text: '“狩猎教学到此结束——接下来就自由发挥，和我全力比拼吧！”' }
      ]).then(() => render());
    }
  } else {
    showToast(`⚔️ 命中 ${m.name}（${m.dmg}/${m.hp}）`, 'amber');
    if (state.isHuntTut && state.huntCoachIdx === 3) state.huntCoachIdx = 4;
  }
}

function exitHuntForceEnd() {
  state.inHunting = false; state.activeHuntMonster = null; state.huntChoices = [];
  showToast('退出狩猎（清空伤害，强制结束回合）', 'rose');
  endPlayerTurn();
}

