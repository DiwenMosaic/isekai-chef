/**
 * 狩猎 UI 适配器（全部通过 ChefGame.Engine.dispatch 执行，零直接状态修改）
 */
async function enterHuntLv(lv) {
  if (!state.huntingUnlocked) return;
  const res = await Engine.dispatch(state, { seat: 0, type: 'ENTER_HUNT', level: lv }, uiResolver);
  if (!res.ok) { showToast(res.message, 'rose'); return; }
  if (state.isHuntTut && lv === 1 && state.huntCoachIdx === 1) {
    const slimeTpl = MONSTER_POOLS[1][0];
    const slime = { ...Engine.cloneCardInstance(slimeTpl, 'tut_hunt_slime'), dmg: 0 };
    const others = shuffle(MONSTER_POOLS[1].slice(1)).slice(0, 2).map(m => ({ ...Engine.cloneCardInstance(m, nextUid('mon')), dmg: 0 }));
    state.players[0].huntChoices = [slime, ...others];
    state.huntCoachIdx = 2;
  }
  SFX.click();
  render();
}

async function startHuntMonster(monUid) {
  const res = await Engine.dispatch(state, { seat: 0, type: 'START_HUNT', monUid }, uiResolver);
  if (!res.ok) { showToast(res.message, 'rose'); return; }
  SFX.hit();
  render();
}

async function strikeHuntMonster() {
  const res = await Engine.dispatch(state, { seat: 0, type: 'STRIKE_HUNT' }, uiResolver);
  if (!res.ok) { showToast(res.message, 'rose'); return; }
  if (window.spawnFloatText) {
    window.spawnFloatText(document.getElementById('panel-hunting'), res.defeated ? '讨伐成功!' : '-1 HP', res.defeated ? 'emerald' : 'rose');
  }
  if (res.defeated) {
    SFX.huntWin();
    if (state.isHuntTut) {
      state.isHuntTut = false;
      state.tutorialActive = false;
      updateCoach();
      await playVN([
        { side: 'enemy', name: '蕾娜 · 绯红林地猎手厨娘', avatar: '🏹', text: '“漂亮！捕获的魔物已经变成 0 费极品食材飞进你的手牌了！”' },
        { side: 'enemy', name: '蕾娜 · 绯红林地猎手厨娘', avatar: '🏹', text: '“狩猎教学到此结束，接下来自由发挥，和我全力比拼吧！”' }
      ]);
    }
  } else {
    SFX.hit();
    if (state.isHuntTut && state.huntCoachIdx === 3) state.huntCoachIdx = 4;
  }
  render();
}

function damageMonster(amt) {
  return Engine.damageMonster(state, 0, amt, uiResolver.onEvent);
}

async function exitHuntForceEnd() {
  await Engine.dispatch(state, { seat: 0, type: 'EXIT_HUNT' }, uiResolver);
  endPlayerTurn();
}
