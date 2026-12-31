/**
 * 回合切换、胜负判定与敌人智能 AI（含巴鲁克教学脚本 + 第 2-5 关算牌与随机保底方向）
 */
// ==================== START & TURN FLOW ====================
function startStage(stageNum, showIntro = true) {
  const enemy = ENEMIES.find(e => e.stage === stageNum) || ENEMIES[0];
  state.screen = 'game'; state.stage = stageNum; state.enemy = enemy;
  state.turn = 1; state.gameOver = false;
  state.playerTraffic = 0; state.bonusTraffic = 0; state.stamina = 0; state.gold = 0;
  state.deck = createDeck(stageNum); state.discard = []; state.hand = [];
  state.ownedCustomers = []; state.reservedCustomers = []; state.cookware = createCookware('p');

  state.enemyTraffic = 0; state.enemyBonusTraffic = 0; state.enemyStamina = 0; state.enemyGold = 0;
  state.enemyDeck = createDeck(stageNum); state.enemyDiscard = []; state.enemyHand = [];
  state.enemyOwnedCustomers = []; state.enemyReservedCustomers = []; state.enemyCookware = createCookware('e');
  state.enemySkillCooldown = 0;
  state.playerHallHalved = false;

  state.customerDeck = createCustomerDeck(stageNum); state.hall = [];
  state.selectedHandIds = []; state.selectedCustomerId = null; state.selectedCustomerZone = null;
  state.detailStripHtml = ''; state.activeMidTab = 'kitchen';
  state.huntingUnlocked = stageNum >= 3; state.inHunting = false;
  state.huntChoices = []; state.activeHuntMonster = null;
  state.tutorialActive = !!enemy.hasTutorial; state.tutorialStep = 0;
  state.enemyLastAction = `${enemy.name}已就位（5张起手牌，3件厨具）`;
  state.logs = [];

  if (stageNum === 1) {
    state.winGoal = 15;
    state.isScriptedTut = true;
    state.tutPhase = 0;
    state.coachIdx = 0;
    state.hall = [
      { uid: 'tut_c1', id: 'c_traveler', name: '饥饿的旅人', icon: '🧳', traffic: 5, satiety: 2, req: 3, gold: 10, eaten: 0, fedDelic: 0, effect: '无。', flavorText: '刚进城门的旅人，两口甜番茄就能让他满意。' }
    ];
    state.hand = [
      { ...INGREDIENT_TEMPLATES.find(i => i.id === 'honey_berry'), uid: 'tut_t1' },
      { ...INGREDIENT_TEMPLATES.find(i => i.id === 'honey_berry'), uid: 'tut_t2' }
    ];
    state.enemyHand = [
      { ...INGREDIENT_TEMPLATES.find(i => i.id === 'plains_chicken'), uid: 'tut_ec1' },
      { ...INGREDIENT_TEMPLATES.find(i => i.id === 'moon_scallion'), uid: 'tut_ec2' },
      { ...INGREDIENT_TEMPLATES.find(i => i.id === 'honey_berry'), uid: 'tut_ec3' }
    ];
    state.tutorialActive = true;
    state.tutorialStep = 0;
    state.enemyLastAction = '巴鲁克：“想拿特级厨师桂冠？先在灶台上一决高下吧！”';
    addLog('教学关开始：目标客流量 15。');
  } else {
    state.winGoal = 40;
    state.isScriptedTut = false;
    state.isHuntTut = (stageNum === 3);
    state.huntCoachIdx = 0;
    if (stageNum === 3) {
      state.stamina = 2; // Enough to defeat 1st tutorial monster (ATK 1, HP 2) right away!
      state.tutorialActive = true;
    }
    drawFor('player', 5);
    drawFor('enemy', 5);
    refillHall();
    addLog(`挑战开始！对手：${enemy.name}（同规则竞技）`);
  }

  document.getElementById('home-screen').classList.add('hidden');
  document.getElementById('game-screen').classList.remove('hidden');
  render();
  if (showIntro) {
    if (stageNum === 1 && state.isScriptedTut) {
      state.isEnemyActing = true;
      playVN([
        { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', text: '“哼，新来的厨师！每年王都只有一人能夺得【年度特级厨师】桂冠，想抢我的风头？咱们靠厨艺说话！”' },
        { side: 'player', name: '你 · 见习厨师', avatar: '👨‍🍳', text: '“正合我意！规则很简单——谁先让拥有顾客的总客流量达到 15（正式赛是40），谁就赢！”' },
        { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', highlight: ['#hall-section', '[data-hall-id="tut_c1"]'], text: '“睁大眼看好了：中间是【大厅】，顾客卡片上的空圈圈是饱腹上限，每吃一道菜填满一圈，并扣减剩余的美味要求！”' },
        { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', highlight: ['#hand-row', '[data-hall-id="tut_c1"]'], text: '“你手上有两颗【蜜露番茄】，先去喂饱大厅里那位【饥饿的旅人】给我看看吧！”' }
      ]).then(() => {
        state.isEnemyActing = false;
        render();
      });
    } else if (stageNum === 2) {
      state.isEnemyActing = true;
      playVN([
        { side: 'enemy', name: '卡修 · 南街铁锅学徒', avatar: '🧑‍🍳', text: '“用你刚刚学会的技术来打倒对手！这一关同样没有狩猎，堂堂正正比拼经营与烹饪吧！”' },
        { side: 'player', name: '你 · 见习厨师', avatar: '👨‍🍳', text: '“放马过来！休顾客、吃食材、配食谱、抢贵宾——看我的！”' }
      ]).then(() => { state.isEnemyActing = false; render(); });
    } else if (stageNum === 3) {
      state.isEnemyActing = true;
      playVN([
        { side: 'enemy', name: '蕾娜 · 绯红林地猎手厨娘', avatar: '🏹', highlight: ['#tab-hunting'], text: '“欢迎来到林地！从这一关开始解锁全新的【🏹 狩猎】环节！”' },
        { side: 'enemy', name: '蕾娜 · 绯红林地猎手厨娘', avatar: '🏹', text: '“我先送你 2 点热身精力！试着进荒原狩猎 1 只【蜜糖史莱姆】，捕获后它会直接变成 0 费强力食材！”' },
        { side: 'player', name: '你 · 见习厨师', avatar: '👨‍🍳', text: '“明白！猎完这一只我就自己来决定战术！”' }
      ]).then(() => { state.isEnemyActing = false; render(); });
    } else {
      openEnemyIntroModal(enemy);
    }
  }
}

function checkWinLoss() {
  recalcTraffic();
  if (state.playerTraffic >= state.winGoal) { state.gameOver = true; SFX.win(); openEndModal(true); return true; }
  if (state.enemyTraffic >= state.winGoal) { state.gameOver = true; SFX.lose(); openEndModal(false); return true; }
  return false;
}


async function endPlayerTurn() {
  if (state.gameOver || state.isEnemyActing) return;
  SFX.click();
  state.isEnemyActing = true;
  state.skipEnemyAnim = false;
  state.selectedHandIds = [];
  state.selectedCustomerId = null;
  state.selectedCustomerZone = null;
  state.detailStripHtml = '';
  state.playerHallHalved = false;
  resetPartialFeeding();
  render();

  await runEnemyTurn();
  hidePoke();
  state.isEnemyActing = false;
  if (checkWinLoss()) { render(); return; }

  // Player prep phase
  state.turn++;
  drawFor('player', 2);
  state.stamina = 0;
  state.ownedCustomers.forEach(c => { c.rested = false; });
  state.cookware.forEach(cw => {
    if (cw.frozen > 0) cw.frozen--;
    if (!cw.dish && cw.staged.length === 0 && cw.frozen === 0) cw.rested = false;
  });
  refillHall();
  render();
}

// ==================== SMART SAME-RULE ENEMY AI (Pokémon-style step broadcast) ====================
async function runEnemyTurn() {
  const eName = state.enemy.name;
  if (state.isScriptedTut && state.tutPhase === 1) {
    state.tutPhase = 2;
    state.tutorialStep = 3;
    await playVN([
      { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', highlight: ['#hall-section'], text: '“啧，大厅里剩下的客人全部都太弱了，老子根本看不上！”' },
      { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', text: '“看好了，花费 1 点精力就能把大厅顾客全部重置换一批！”' }
    ]);
    state.enemyStamina = 3;
    SFX.coin();
    await pokeSay('巴鲁克 休息了【挑剔老饕】并弃牌，获得了 3 点精力！', 720);
    state.enemyStamina = 2;
    state.hall = [
      { uid: 'tut_c_r1', id: 'c_herbalist', name: '行脚药草商', icon: '🌿', traffic: 4, satiety: 2, req: 4, gold: 12, eaten: 0, fedDelic: 0, effect: '无。' },
      { uid: 'tut_c_r2', id: 'c_ranger', name: '森林游侠', icon: '🏹', traffic: 4, satiety: 2, req: 5, gold: 15, eaten: 0, fedDelic: 0, effect: '无。' }
    ];
    SFX.click();
    await pokeSay('巴鲁克 花费 1 点精力刷新了大厅顾客！', 780);
    state.enemyCookware[1].staged = [{ icon: '🍅', name: '蜜露番茄' }];
    SFX.click();
    await pokeSay('巴鲁克 将【蜜露番茄】放入了【秘银砂锅】（付0⚡）！', 700);
    state.enemyStamina = 0;
    state.enemyCookware[1].staged = [];
    state.enemyCookware[1].dish = { name: '《美味佳肴》', total: 4, isPoison: false, ingredients: [{ icon: '🍅', name: '蜜露番茄' }] };
    SFX.cook();
    await pokeSay('巴鲁克 使用【秘银砂锅】烹饪出了《美味佳肴》（美味4）！', 780);
    state.hall = state.hall.filter(x => x.uid !== 'tut_c_r1');
    state.enemyOwnedCustomers.push({ uid: 'tut_e_r1', name: '行脚药草商', icon: '🌿', traffic: 4, satiety: 2, req: 4, gold: 12, rested: false });
    state.enemyCookware[1].dish = null; state.enemyCookware[1].rested = true;
    SFX.serve();
    await pokeSay('巴鲁克 向【行脚药草商】上菜了《美味佳肴》，获得了【行脚药草商】（客流+4）！', 850);
    await pokeSay('巴鲁克 选择了结束回合。', 620);
    hidePoke();
    await playVN([
      { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', text: '“可恶，刷完还是没有满意的贵宾……算了，随手做道菜拿个凑数的吧。”' },
      { side: 'player', name: '你 · 见习厨师', avatar: '👨‍🍳', text: '“太好了！我提前把【微服大小姐】预约了下来！现在把刚出锅的《月光葱爆肉》端给她，就赢定啦！”' }
    ]);
    state.activeMidTab = 'reserved';
    state.coachIdx = 19;
    return;
  }
  // 1. Prep phase
  const drawn = state.turn > 1 ? drawFor('enemy', 2) : 0;
  state.enemyStamina = 0;
  if (state.enemySkillCooldown > 0) state.enemySkillCooldown--;
  state.enemyOwnedCustomers.forEach(c => { c.rested = false; });
  state.enemyCookware.forEach(cw => {
    if (cw.frozen > 0) cw.frozen--;
    if (!cw.dish && cw.staged.length === 0 && cw.frozen === 0) cw.rested = false;
  });
  refillHall();
  if (drawn > 0) { SFX.click(); await pokeSay(`${eName} 抽了 ${drawn} 张牌！`); }

  // Helper: try to serve already-cooked dishes to reachable customers (checks satiety & remReq!)
  const getTargets = () => [
    ...state.enemyReservedCustomers.map(c => ({ c, zone: 'eres' })),
    ...state.hall.map(c => ({ c, zone: 'hall' }))
  ].filter(({ c }) => !c.isVagabond && (c.eaten || 0) < c.satiety)
   .sort((a, b) => effTraffic(b.c) - effTraffic(a.c));

  async function tryServeEnemyDishes() {
    let servedAny = false;
    const targets = getTargets();
    for (const cw of state.enemyCookware) {
      if (!cw.dish) continue;
      const match = targets.find(({ c }) => (c.eaten || 0) < c.satiety && remReqOf(c) <= cw.dish.total);
      if (!match) continue;
      const t = match.c;
      const dName = cw.dish.name;
      const dVal = cw.dish.total;
      t.eaten = (t.eaten || 0) + 1;
      t.fedDelic = (t.fedDelic || 0) + dVal;
      cw.dish.ingredients.forEach(i => state.enemyDiscard.push(i));
      const extraDraw = cw.dish.drawOnServe || 0;
      const hb = cw.dish.hallTrafficBuff || 0;
      const exTraf = cw.dish.trafficBonus || 0;
      cw.dish = null;
      cw.rested = true;
      servedAny = true;

      if (match.zone === 'hall') state.hall = state.hall.filter(x => x.uid !== t.uid);
      else state.enemyReservedCustomers = state.enemyReservedCustomers.filter(x => x.uid !== t.uid);
      const got = effTraffic(t);
      state.enemyOwnedCustomers.push({ ...t, traffic: got, rested: false, eaten: 0, fedDelic: 0 });
      state.enemyBonusTraffic += exTraf;
      state.enemyGold += t.gold || 0;
      const idx = targets.indexOf(match);
      if (idx >= 0) targets.splice(idx, 1);

      SFX.serve();
      await pokeSay(`${eName} 向【${t.name}】上菜了${dName}（美味${dVal}），获得了【${t.name}】（客流+${got}）！`, 820);
      if (extraDraw > 0) { drawFor('enemy', extraDraw); await pokeSay(`因为${dName}的效果，${eName}抽了 ${extraDraw} 张牌！`, 620); }
      if (hb > 0) { state.hall.forEach(hc => { if (!hc.isVagabond) hc.traffic += hb; }); await pokeSay(`因为${dName}的效果，大厅顾客客流量+${hb}！`, 620); }
      if (exTraf > 0) await pokeSay(`因为${dName}的效果，${eName}额外客流量+${exTraf}！`, 620);
    }
    return servedAny;
  }

  // First: serve any dishes already waiting in cookware
  await tryServeEnemyDishes();

  // 2. SMART ENEMY AI: enumerate raw serves, all cookware combos (1..cap), abilities, and rich fallback directions
  const targetsNow = getTargets();
  const readyCws = state.enemyCookware.filter(cw => !cw.frozen && !cw.rested && !cw.dish && cw.staged.length === 0);
  const handIngs = state.enemyHand.filter(c => c.kind === 'ingredient' && c.costType !== 'discard');

  const calcMaxStaFor = (chosenUids) => {
    const restSta = state.enemyOwnedCustomers.filter(c => !c.rested).length;
    const medSta = state.enemyHand.filter(c => c.kind === 'ability' && c.id === 'meditate').length * 2;
    const discardable = state.enemyHand.filter(c => c.kind === 'ingredient' && c.costType !== 'discard' && !chosenUids.has(c.uid)).length;
    return state.enemyStamina + restSta + medSta + discardable * 2;
  };

  const ensureEnemyStamina = async (targetSta, protectedUids = new Set()) => {
    if (state.enemyStamina >= targetSta) return;
    // 2a. Free 0-cost meditate first
    for (let i = state.enemyHand.length - 1; i >= 0 && state.enemyStamina < targetSta; i--) {
      const c = state.enemyHand[i];
      if (c.kind === 'ability' && c.id === 'meditate') {
        state.enemyHand.splice(i, 1); state.enemyDiscard.push(c);
        state.enemyStamina += 2;
        SFX.coin();
        await pokeSay(`${eName} 发动了【冥想沉淀】，获得了 2 点精力！`, 560);
      }
    }
    // 2b. Rest owned customers (+1⚡ each, no card loss)
    for (const c of state.enemyOwnedCustomers) {
      if (state.enemyStamina >= targetSta) break;
      if (!c.rested) {
        c.rested = true;
        state.enemyStamina += 1;
        SFX.coin();
        await pokeSay(`${eName} 休息了【${c.name}】，获得了 1 点精力！`, 500);
      }
    }
    // 2c. Discard weakest unprotected ingredients (+2⚡ each)
    while (state.enemyStamina < targetSta) {
      let weakIdx = -1, weakScore = 999;
      state.enemyHand.forEach((c, idx) => {
        if (c.kind === 'ingredient' && !protectedUids.has(c.uid) && c.costType !== 'discard') {
          const v = (c.baseVal || 0) + (c.cookBonus || 0) - (c.cost || 0) * 0.5;
          if (v < weakScore) { weakScore = v; weakIdx = idx; }
        }
      });
      if (weakIdx === -1) break;
      const [dropped] = state.enemyHand.splice(weakIdx, 1);
      state.enemyDiscard.push(dropped);
      state.enemyStamina += 2;
      SFX.coin();
      await pokeSay(`${eName} 丢弃了【${dropped.name}】，获得了 2 点精力！`, 540);
    }
  };

  const canRunSignatureSkill = () => {
    if (state.enemySkillCooldown > 0) return false;
    const st = state.enemy.stage;
    if (st === 1 && !hasVagabond()) return true;
    if (st === 2 && !state.playerHallHalved) return true;
    if (st === 3 && state.enemyHand.length <= 6) return true;
    if (st === 4 && state.cookware.some(cw => cw.frozen === 0 && !cw.dish)) return true;
    if (st === 5 && state.hall.length > 0 && state.enemyReservedCustomers.length < 3) return true;
    return false;
  };

  const executeSignatureSkill = async () => {
    const sk = state.enemy.skill;
    if (state.enemyStamina < sk.cost) return false;
    const st = state.enemy.stage;
    if (st === 1 && !hasVagabond()) {
      state.enemyStamina -= sk.cost; state.enemySkillCooldown = 2;
      state.hall.unshift({ ...VAGABOND_CARD, uid: nextUid('cus'), rested: false, eaten: 0, fedDelic: 0 });
      if (state.hall.length > 6) state.hall.pop();
      SFX.enemy();
      await pokeSay(`${eName} 发动了【${sk.name}】！将【流浪汉】加入了大厅！`, 820);
      return true;
    }
    if (st === 2 && !state.playerHallHalved) {
      state.enemyStamina -= sk.cost; state.enemySkillCooldown = 2;
      state.playerHallHalved = true;
      SFX.enemy();
      await pokeSay(`${eName} 发动了【${sk.name}】！下个你的回合，大厅顾客客流量减半！`, 860);
      return true;
    }
    if (st === 3) {
      state.enemyStamina -= sk.cost; state.enemySkillCooldown = 1;
      const lv = Math.random() < 0.45 ? 2 : 1;
      const m = shuffle(MONSTER_POOLS[lv])[0];
      state.enemyHand.push({ ...m, uid: nextUid('em'), kind: 'ingredient', cost: 0, costType: 'stamina', isLoot: true });
      SFX.huntWin();
      await pokeSay(`${eName} 发动了【${sk.name}】！捕获了【${m.name}】加入手牌！`, 820);
      return true;
    }
    if (st === 4) {
      const tcw = state.cookware.find(cw => cw.frozen === 0 && !cw.dish);
      if (tcw) {
        state.enemyStamina -= sk.cost; state.enemySkillCooldown = 2;
        tcw.frozen = 1;
        SFX.poison();
        await pokeSay(`${eName} 发动了【${sk.name}】！冻结了你的【${tcw.name}】1回合！`, 820);
        return true;
      }
    }
    if (st === 5 && state.hall.length > 0 && state.enemyReservedCustomers.length < 3) {
      state.enemyStamina -= sk.cost; state.enemySkillCooldown = 2;
      let bestIdx = 0;
      state.hall.forEach((c, i) => { if (c.traffic > state.hall[bestIdx].traffic) bestIdx = i; });
      const [taken] = state.hall.splice(bestIdx, 1);
      state.enemyReservedCustomers.push(taken);
      refillHall();
      SFX.enemy();
      await pokeSay(`${eName} 发动了【${sk.name}】！将【${taken.name}】划入了自己的预约席！`, 820);
      return true;
    }
    return false;
  };

  // Generate all 1..maxLen subsets of hand ingredients
  const buildCombos = (arr, maxLen) => {
    const res = [];
    const lim = Math.min(arr.length, maxLen);
    const dfs = (start, cur) => {
      if (cur.length > 0) res.push(cur.slice());
      if (cur.length === lim) return;
      for (let i = start; i < arr.length; i++) {
        cur.push(arr[i]);
        dfs(i + 1, cur);
        cur.pop();
      }
    };
    dfs(0, []);
    return res;
  };

  // Collect candidate plans (direct raw serves + cookware combos across ALL ready cookware)
  const plans = [];
  // 2.1 Direct raw serves (saves cookware stamina!)
  for (const ing of handIngs) {
    if (ing.rawPoison || ing.id === 'rock_boar' || ing.id === 'glow_shroom') continue;
    const val = ing.baseVal || 0;
    if (val <= 0) continue;
    const cost = ing.cost || 0;
    const uidSet = new Set([ing.uid]);
    if (calcMaxStaFor(uidSet) < cost) continue;
    for (const { c, zone } of targetsNow) {
      if (remReqOf(c) <= val && (c.eaten || 0) < c.satiety) {
        const score = effTraffic(c) * 3.1
          + (ing.freeRawSatiety ? 4 : 0)
          + (ing.drawOnServe || 0) * 2.2
          + (ing.staminaOnServe || 0) * 1.8
          + (ing.trafficBonusOnServe || 0) * 2.5
          - cost * 1.0 + 1.5; // slight bonus for saving cookware
        plans.push({ type: 'raw', ing, target: c, zone, neededSta: cost, protectedUids: uidSet, score });
      }
    }
  }
  // 2.2 Cooked dishes across every ready cookware & every 1..cap combo
  if (readyCws.length > 0 && handIngs.length > 0 && targetsNow.length > 0) {
    const capPool = handIngs.slice(0, 7); // keep search instant even with large hand
    for (const cw of readyCws) {
      const combos = buildCombos(capPool, cw.cap);
      for (const ings of combos) {
        const totalCost = ings.reduce((s, x) => s + (x.cost || 0), 0) + cw.cost;
        const uidSet = new Set(ings.map(x => x.uid));
        if (calcMaxStaFor(uidSet) < totalCost) continue;
        const dish = evaluateCookGroup(ings, cw);
        if (dish.isPoison) continue;
        for (const { c, zone } of targetsNow) {
          if (remReqOf(c) <= dish.total && (c.eaten || 0) < c.satiety) {
            const over = Math.max(0, dish.total - remReqOf(c));
            const score = effTraffic(c) * 3.0
              + (dish.trafficBonus || 0) * 2.6
              + (dish.drawOnServe || 0) * 2.2
              + (dish.hallTrafficBuff || 0) * 3.0
              - totalCost * 1.05
              - ings.length * 0.55
              - over * 0.25;
            plans.push({ type: 'cook', cw, ings, dish, target: c, zone, neededSta: totalCost, protectedUids: uidSet, score });
          }
        }
      }
    }
  }

  plans.sort((a, b) => b.score - a.score);
  // Slight personality variety: Stage 2 occasionally picks the 2nd-best valid line; higher stages play sharper
  let bestPlan = null;
  if (plans.length > 0) {
    const pickIdx = (state.enemy.stage === 2 && plans.length > 1 && Math.random() < 0.25) ? 1 : 0;
    bestPlan = plans[pickIdx];
  }

  const sk = state.enemy.skill;
  let wantSkill = canRunSignatureSkill() && Math.random() < (state.enemy.stage === 2 ? 0.6 : 0.72);
  // Ensure Vagabond/skill happens first if affordable alongside plan, or drop skill if it would break bestPlan
  if (wantSkill && bestPlan) {
    if (calcMaxStaFor(bestPlan.protectedUids) < bestPlan.neededSta + sk.cost) wantSkill = false;
  }

  if (bestPlan) {
    const goalSta = bestPlan.neededSta + (wantSkill ? sk.cost : 0);
    await ensureEnemyStamina(goalSta, bestPlan.protectedUids);
    if (wantSkill && state.enemyStamina >= sk.cost) {
      await executeSignatureSkill();
    }
    if (bestPlan.type === 'raw' && state.enemyStamina >= bestPlan.neededSta) {
      const ing = bestPlan.ing;
      const t = bestPlan.target;
      state.enemyStamina -= (ing.cost || 0);
      state.enemyHand = state.enemyHand.filter(c => c.uid !== ing.uid);
      state.enemyDiscard.push(ing);
      if (bestPlan.zone === 'hall') state.hall = state.hall.filter(x => x.uid !== t.uid);
      else state.enemyReservedCustomers = state.enemyReservedCustomers.filter(x => x.uid !== t.uid);
      const got = effTraffic(t);
      state.enemyOwnedCustomers.push({ ...t, traffic: got, rested: false, eaten: 0, fedDelic: 0 });
      state.enemyBonusTraffic += (ing.trafficBonusOnServe || 0);
      state.enemyGold += t.gold || 0;
      if (ing.drawOnServe) drawFor('enemy', ing.drawOnServe);
      if (ing.staminaOnServe) state.enemyStamina += ing.staminaOnServe;
      SFX.serve();
      await pokeSay(`${eName} 直接用【${ing.name}】满足了【${t.name}】（客流+${got}）！`, 820);
    } else if (bestPlan.type === 'cook' && state.enemyStamina >= bestPlan.neededSta) {
      for (const ing of bestPlan.ings) {
        state.enemyStamina -= (ing.cost || 0);
        state.enemyHand = state.enemyHand.filter(c => c.uid !== ing.uid);
        bestPlan.cw.staged.push(ing);
        SFX.click();
        await pokeSay(`${eName} 将【${ing.name}】放入了【${bestPlan.cw.name}】（付${ing.cost || 0}⚡）！`, 540);
      }
      state.enemyStamina -= bestPlan.cw.cost;
      bestPlan.cw.dish = evaluateCookGroup(bestPlan.cw.staged, bestPlan.cw);
      bestPlan.cw.staged = [];
      SFX.cook();
      await pokeSay(`${eName} 使用【${bestPlan.cw.name}】烹饪出了${bestPlan.cw.dish.name}（美味${bestPlan.cw.dish.total}）！`, 760);
      await tryServeEnemyDishes();
    }
  } else {
    // 3. NO optimal 1-turn capture: randomly choose a rich strategic direction!
    const options = [];
    if (canRunSignatureSkill() && calcMaxStaFor(new Set()) >= sk.cost) options.push('skill', 'skill');
    if (state.hall.some(c => !c.isVagabond) && state.enemyReservedCustomers.length < 3 && calcMaxStaFor(new Set()) >= 1) options.push('reserve', 'reserve');
    if (state.customerDeck.length > 0 && calcMaxStaFor(new Set()) >= 1) options.push('refresh');
    const usefulAbility = state.enemyHand.find(c => c.kind === 'ability' && c.id !== 'meditate' && calcMaxStaFor(new Set([c.uid])) >= (c.cost || 0));
    if (usefulAbility) options.push('ability');
    // Pre-cook a dish for next turn!
    let preCookPlan = null;
    if (readyCws.length > 0 && handIngs.length > 0) {
      const cw = readyCws.slice().sort((a, b) => a.cost - b.cost)[0];
      const safeIngs = handIngs.filter(x => !x.rawPoison && x.id !== 'rock_boar').sort((a, b) => ((b.baseVal || 0) + (b.cookBonus || 0)) - ((a.baseVal || 0) + (a.cookBonus || 0)));
      const pick = safeIngs.slice(0, Math.min(cw.cap, safeIngs.length, 2));
      if (pick.length > 0) {
        const pSet = new Set(pick.map(x => x.uid));
        const pCost = pick.reduce((s, x) => s + (x.cost || 0), 0) + cw.cost;
        const pDish = evaluateCookGroup(pick, cw);
        if (!pDish.isPoison && calcMaxStaFor(pSet) >= pCost) {
          preCookPlan = { cw, ings: pick, cost: pCost, uidSet: pSet };
          options.push('prestage', 'prestage');
        }
      }
    }
    options.push('save');

    const choice = options[Math.floor(Math.random() * options.length)];
    if (choice === 'skill') {
      await ensureEnemyStamina(sk.cost, new Set());
      await executeSignatureSkill();
    } else if (choice === 'reserve') {
      await ensureEnemyStamina(1, new Set());
      if (state.enemyStamina >= 1) {
        const cands = state.hall.filter(c => !c.isVagabond).sort((a, b) => effTraffic(b) - effTraffic(a));
        if (cands.length) {
          const target = cands[0];
          state.enemyStamina -= 1;
          state.hall = state.hall.filter(x => x.uid !== target.uid);
          state.enemyReservedCustomers.push(target);
          refillHall();
          SFX.click();
          await pokeSay(`${eName} 花费 1⚡ 预约了【${target.name}】（客流${target.traffic}），防止被你抢走！`, 820);
        }
      }
    } else if (choice === 'refresh') {
      await ensureEnemyStamina(1, new Set());
      if (state.enemyStamina >= 1 && state.customerDeck.length > 0) {
        state.enemyStamina -= 1;
        state.hall = [];
        refillHall();
        SFX.click();
        await pokeSay(`${eName} 嫌大厅客人太弱，花费 1⚡ 刷新了大厅！`, 820);
      }
    } else if (choice === 'ability' && usefulAbility) {
      await ensureEnemyStamina(usefulAbility.cost || 0, new Set([usefulAbility.uid]));
      if (state.enemyStamina >= (usefulAbility.cost || 0)) {
        state.enemyStamina -= (usefulAbility.cost || 0);
        state.enemyHand = state.enemyHand.filter(x => x.uid !== usefulAbility.uid);
        state.enemyDiscard.push(usefulAbility);
        if (usefulAbility.id === 'guild_supply') { drawFor('enemy', 2); await pokeSay(`${eName} 发动【${usefulAbility.name}】，抽了 2 张牌！`, 720); }
        else if (usefulAbility.id === 'forage_fruit') {
          const plant = state.enemyDeck.find(x => x.kind === 'ingredient' && (x.tags || []).includes('植物'));
          if (plant) { state.enemyDeck = state.enemyDeck.filter(x => x.uid !== plant.uid); state.enemyHand.push(plant); await pokeSay(`${eName} 发动【${usefulAbility.name}】，找到了【${plant.name}】！`, 720); }
          else { drawFor('enemy', 1); await pokeSay(`${eName} 发动【${usefulAbility.name}】，抽了 1 张牌！`, 720); }
        } else if (usefulAbility.id === 'bard_call' && state.customerDeck.length > 0) {
          const nc = state.customerDeck.shift();
          if (state.hall.length >= 6) state.hall.pop();
          state.hall.unshift(nc);
          await pokeSay(`${eName} 发动【${usefulAbility.name}】，招徕了【${nc.name}】进入大厅！`, 760);
        } else if (usefulAbility.id === 'hunter_instinct') {
          state.enemyStamina += 1; drawFor('enemy', 1);
          await pokeSay(`${eName} 发动【${usefulAbility.name}】，获得 1⚡ 并抽 1 张牌！`, 720);
        }
      }
    } else if (choice === 'prestage' && preCookPlan) {
      await ensureEnemyStamina(preCookPlan.cost, preCookPlan.uidSet);
      if (state.enemyStamina >= preCookPlan.cost) {
        for (const ing of preCookPlan.ings) {
          state.enemyStamina -= (ing.cost || 0);
          state.enemyHand = state.enemyHand.filter(c => c.uid !== ing.uid);
          preCookPlan.cw.staged.push(ing);
          SFX.click();
          await pokeSay(`${eName} 将【${ing.name}】放入了【${preCookPlan.cw.name}】（备菜）！`, 540);
        }
        state.enemyStamina -= preCookPlan.cw.cost;
        preCookPlan.cw.dish = evaluateCookGroup(preCookPlan.cw.staged, preCookPlan.cw);
        preCookPlan.cw.staged = [];
        SFX.cook();
        await pokeSay(`${eName} 提前用【${preCookPlan.cw.name}】备好了${preCookPlan.cw.dish.name}（美味${preCookPlan.cw.dish.total}）留到下回合！`, 820);
      }
    } else {
      await pokeSay(`${eName} 暂时按兵不动，保留手牌蓄势待发。`, 650);
    }
  }

  resetPartialFeeding();
  refillHall();
  await pokeSay(`${eName} 选择了结束回合。`, 580);
}

