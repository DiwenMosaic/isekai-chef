/**
 * 回合切换、胜负判定与敌人 AI。
 *
 * 正常对局中，AI 与玩家共用同一套 ChefGame.Engine 规则内核：
 *   - 玩家：Engine.dispatch({ seat: 0, ... }, uiResolver)
 *   - AI  ：Engine.dispatch({ seat: 1, ... }, aiResolver)
 * AI 只负责“读局面 → 选动作”，不直接改任何游戏状态；卡牌效果、费用校验、
 * 时点触发、胜负判定全部由引擎统一完成。第 1 关教学中的巴鲁克台词/演示
 * 是唯一的脚本化特例。
 */
// ==================== START & TURN FLOW ====================
function startStage(stageNum, showIntro = true) {
  const enemy = ENEMIES.find(e => e.stage === stageNum) || ENEMIES[0];

  // 用规则内核重建完全对称的双座位状态：players[0] / players[1] 字段一致，
  // 敌人只是“由 AI 操控的座位 1”。双方都使用符合上限的 loadout（主卡组 10 / 菜谱 10 / 厨具 3）。
  const playerLoadout = Profile.getPlayerLoadoutForStage(stageNum);
  const enemyLoadout = Profile.getEnemyLoadoutForStage(stageNum);
  Engine.initGameState(state, {
    stage: stageNum,
    winGoal: stageNum === 1 ? 15 : 40,
    heroes: [null, enemy],
    loadouts: [playerLoadout, enemyLoadout]
  });
  // 金币是跨关卡的采购货币：进入关卡时沿用档案中的余额
  state.players[0].gold = Profile.data.gold;

  Object.assign(state, {
    screen: 'game',
    enemy,
    isEnemyActing: false,
    skipEnemyAnim: false,
    isScriptedTut: false,
    isHuntTut: false,
    huntCoachIdx: 0,
    tutPhase: 0,
    coachIdx: 0,
    selectedHandIds: [],
    selectedCustomerId: null,
    selectedCustomerZone: null,
    detailStripHtml: '',
    activeMidTab: 'owned',
    tutorialActive: !!enemy.hasTutorial,
    tutorialStep: 0,
    enemyLastAction: `${enemy.name}已就位`
  });

  if (stageNum === 1) {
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
    addLog(`挑战开始！对手：${enemy.name}`);
  }

  document.getElementById('home-screen').classList.add('hidden');
  const shopScreen = document.getElementById('shop-screen');
  if (shopScreen) shopScreen.classList.add('hidden');
  document.getElementById('game-screen').classList.remove('hidden');
  if (window.clearTargeting) window.clearTargeting();
  render();
  if (showIntro) {
    if (stageNum === 1 && state.isScriptedTut) {
      state.isEnemyActing = true;
      playVN([
        { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', text: '“哼，新来的厨师！每年王都只有一人能夺得【年度特级厨师】桂冠，想抢我的风头？咱们靠厨艺说话！”' },
        { side: 'player', name: '你 · 见习厨师', avatar: '👨‍🍳', text: '“正合我意！谁先让已拥有顾客的总客流量达到 15，谁就赢！”' },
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
  if (state.playerTraffic >= state.winGoal) {
    state.gameOver = true;
    Profile.syncGoldFromGame(state.players[0].gold);
    SFX.win(); openEndModal(true); return true;
  }
  if (state.enemyTraffic >= state.winGoal) {
    state.gameOver = true;
    Profile.syncGoldFromGame(state.players[0].gold);
    SFX.lose(); openEndModal(false); return true;
  }
  return false;
}

async function endPlayerTurn() {
  if (state.gameOver || state.isEnemyActing) return;
  SFX.click();
  state.isEnemyActing = true;
  state.skipEnemyAnim = false;
  if (window.clearTargeting) window.clearTargeting();
  state.selectedHandIds = [];
  state.selectedCustomerId = null;
  state.selectedCustomerZone = null;
  state.detailStripHtml = '';
  render();

  // 统一走引擎 END_TURN：清理上回合未满足顾客、切换行动座位、
  // 为下一座位执行准备阶段（抽牌/精力归零/唤醒/冻结递减/大厅补位）。
  const endRes = await Engine.dispatch(state, { seat: 0, type: 'END_TURN' }, uiResolver);
  if (!endRes.ok) {
    state.isEnemyActing = false;
    showToast(endRes.message || '无法结束回合', 'rose');
    render();
    return;
  }
  render();

  await runEnemyTurn(endRes);
  hidePoke();
  state.isEnemyActing = false;
  if (checkWinLoss()) { render(); return; }
  render();
}

// ==================== AI: SAME ENGINE, SEAT 1 ====================
const AI_SEAT = 1;

function aiSeat() { return state.players[AI_SEAT]; }
function aiEffTraffic(c) { return Engine.getEffectiveTraffic(state, c, AI_SEAT); }
function aiIngredientValue(c) {
  return (c.baseVal || 0) + (c.cookBonus || 0) - (c.cost || 0) * 0.5
    + (c.drawOnServe || 0) * 0.9 + (c.staminaOnServe || 0) * 0.7
    + (c.trafficBonusOnServe || 0) * 1.1;
}

const aiResolver = {
  onEvent() {},
  confirm() { return true; },
  choose(seat, req) {
    const opts = (req && Array.isArray(req.options)) ? req.options.slice() : [];
    if (!opts.length) return null;
    if (req.kind === 'customer') {
      opts.sort((a, b) => aiEffTraffic(b) - aiEffTraffic(a));
    } else {
      opts.sort((a, b) => aiIngredientValue(b) - aiIngredientValue(a));
    }
    return opts[0];
  }
};

async function aiDispatch(action) {
  return Engine.dispatch(state, { ...action, seat: AI_SEAT }, aiResolver);
}

async function aiSay(text, ms = 560) {
  if (!text) return;
  await pokeSay(text, ms);
}

function aiTargets() {
  const p = aiSeat();
  return [
    ...p.reservedCustomers.map(c => ({ c, zone: 'reserved' })),
    ...state.shared.hall.map(c => ({ c, zone: 'hall' }))
  ].filter(({ c }) => !c.isVagabond && (c.eaten || 0) < c.satiety)
    .sort((a, b) => aiEffTraffic(b.c) - aiEffTraffic(a.c));
}

function aiMaxStamina(protectedUids = new Set()) {
  const p = aiSeat();
  let total = p.stamina;
  total += p.hand.filter(c => c.kind === 'ability' && c.id === 'meditate').length * 2;
  total += p.ownedCustomers.filter(c => !c.rested).length;
  total += p.hand.filter(c => c.kind === 'ingredient' && c.costType !== 'discard' && !protectedUids.has(c.uid)).length * 2;
  return total;
}

async function aiEnsureStamina(target, protectedUids = new Set()) {
  const eName = state.enemy.name;
  for (let guard = 0; guard < 40 && !state.gameOver; guard++) {
    const p = aiSeat();
    if (p.stamina >= target) return;

    // 1) 免费能力卡：冥想沉淀
    const med = p.hand.find(c => c.kind === 'ability' && c.id === 'meditate');
    if (med) {
      const res = await aiDispatch({ type: 'PLAY_ABILITY', cardUid: med.uid });
      if (res.ok) { await aiSay(`${eName} 发动了【${med.name}】，获得 2 点精力！`, 520); continue; }
    }

    // 2) 休息已有顾客（基础 +1⚡）
    const restCus = p.ownedCustomers.find(c => !c.rested);
    if (restCus) {
      const res = await aiDispatch({ type: 'REST_CUSTOMER', cusUid: restCus.uid, useSkill: false });
      if (res.ok) { await aiSay(`${eName} 休息了【${restCus.name}】，获得 1 点精力！`, 480); continue; }
    }

    // 3) 弃置最弱的非保护食材换 2⚡
    const cands = p.hand.filter(c => c.kind === 'ingredient' && c.costType !== 'discard' && !protectedUids.has(c.uid));
    if (!cands.length) return;
    cands.sort((a, b) => aiIngredientValue(a) - aiIngredientValue(b));
    const drop = cands[0];
    const res = await aiDispatch({ type: 'DISCARD_FOR_STAMINA', cardUid: drop.uid });
    if (!res.ok) return;
    await aiSay(`${eName} 弃置了【${drop.name}】，获得 2 点精力！`, 500);
  }
}

function aiBuildCombos(arr, maxLen) {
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
}

function aiRecipeValue(r) {
  return (r.bonusDelic || 0) + (Array.isArray(r.effects) ? r.effects.length * 1.5 : 0);
}

function aiChooseRecipe(ings) {
  const matches = Engine.getMatchingRecipes(state, AI_SEAT, ings);
  if (!matches.length) return null;
  matches.sort((a, b) => aiRecipeValue(b) - aiRecipeValue(a));
  return matches[0];
}

function aiDishBonusScore(ings) {
  let score = 0;
  ings.forEach(i => {
    score += (i.drawOnServe || 0) * 2.2 + (i.staminaOnServe || 0) * 1.8
      + (i.trafficBonusOnServe || 0) * 2.5 + (i.goldBonusOnServe || 0) * 1.5
      + (i.purgeHall ? 3 : 0);
  });
  return score;
}

function aiGeneratePlans() {
  const p = aiSeat();
  const targetsNow = aiTargets();
  const handIngs = p.hand.filter(c => c.kind === 'ingredient' && c.costType !== 'discard');
  const plans = [];

  // 1) 生吃上菜
  for (const ing of handIngs) {
    if (ing.rawPoison || (ing.rawPoisonChance || 0) > 0) continue;
    const val = ing.baseVal || 0;
    if (val <= 0) continue;
    const cost = ing.cost || 0;
    const uidSet = new Set([ing.uid]);
    if (aiMaxStamina(uidSet) < cost) continue;
    for (const t of targetsNow) {
      if (Engine.remReqOf(t.c) <= val && (t.c.eaten || 0) < t.c.satiety) {
        const score = aiEffTraffic(t.c) * 3.1
          + (ing.freeRawSatiety ? 4 : 0)
          + (ing.drawOnServe || 0) * 2.2
          + (ing.staminaOnServe || 0) * 1.8
          + (ing.trafficBonusOnServe || 0) * 2.5
          + (ing.goldBonusOnServe || 0) * 1.5
          - cost * 1.0 + 1.5;
        plans.push({ type: 'raw', ing, target: t.c, zone: t.zone, neededSta: cost, protectedUids: uidSet, score });
      }
    }
  }

  // 2) 烹饪上菜（含菜谱卡融合）
  const readyCws = p.cookware.filter(cw => !cw.frozen && !cw.rested && !cw.dish && cw.staged.length === 0);
  if (readyCws.length > 0 && handIngs.length > 0 && targetsNow.length > 0) {
    const capPool = handIngs.slice(0, 7);
    for (const cw of readyCws) {
      const combos = aiBuildCombos(capPool, cw.cap);
      for (const ings of combos) {
        const totalCost = ings.reduce((s, x) => s + (x.cost || 0), 0) + cw.cost;
        const uidSet = new Set(ings.map(x => x.uid));
        if (aiMaxStamina(uidSet) < totalCost) continue;
        let dish = Engine.evaluateCookGroup(state, AI_SEAT, ings, cw);
        if (dish.isPoison) continue;
        const recipe = aiChooseRecipe(ings);
        if (recipe) dish = Engine.applyRecipeCardToDish(dish, recipe);
        for (const t of targetsNow) {
          if ((t.c.eaten || 0) >= t.c.satiety) continue;
          if (Engine.remReqOf(t.c) <= dish.total) {
            const over = Math.max(0, dish.total - Engine.remReqOf(t.c));
            const score = aiEffTraffic(t.c) * 3.0
              + aiDishBonusScore(ings)
              + (recipe ? aiRecipeValue(recipe) * 0.8 : 0)
              - totalCost * 1.05
              - ings.length * 0.55
              - over * 0.25;
            plans.push({ type: 'cook', cw, ings, recipe, dish, target: t.c, zone: t.zone, neededSta: totalCost, protectedUids: uidSet, score });
          }
        }
      }
    }
  }

  plans.sort((a, b) => b.score - a.score);
  return plans;
}

async function aiDescribeServe(eName, res, target, servedName, val) {
  if (res.poisoned) {
    await aiSay(`${eName} 的${servedName}含毒，弃掉了【${target.name}】！`, 700);
    return;
  }
  if (res.satisfied) {
    const got = res.got || 0;
    await aiSay(`${eName} 向【${target.name}】上菜了${servedName}（美味${val}），获得【${target.name}】（客流+${got}）！`, 780);
  } else {
    await aiSay(`${eName} 投喂【${target.name}】${servedName}（美味${val}），还差 ${res.rem}。`, 600);
  }
}

async function aiServeReadyDishes(eName) {
  let servedAny = false;
  for (let guard = 0; guard < 12 && !state.gameOver; guard++) {
    const p = aiSeat();
    const targets = aiTargets();
    let best = null;
    for (const cw of p.cookware) {
      if (!cw.dish || cw.dish.isPoison) continue;
      for (const t of targets) {
        if ((t.c.eaten || 0) >= t.c.satiety) continue;
        if (Engine.remReqOf(t.c) <= cw.dish.total) {
          const score = aiEffTraffic(t.c) - Math.max(0, cw.dish.total - Engine.remReqOf(t.c)) * 0.1;
          if (!best || score > best.score) best = { cw, t, score };
        }
      }
    }
    if (!best) break;
    const { cw, t } = best;
    const dish = cw.dish;
    const res = await aiDispatch({ type: 'SERVE', cwId: cw.id, targetUid: t.c.uid, zone: t.zone });
    if (!res.ok) break;
    servedAny = true;
    await aiDescribeServe(eName, res, t.c, dish.name, dish.total);
  }
  return servedAny;
}

async function aiExecutePlan(plan, eName) {
  if (!plan) return false;
  if (plan.type === 'raw') {
    const { ing, target } = plan;
    const res = await aiDispatch({ type: 'SERVE', cardUid: ing.uid, targetUid: target.uid, zone: plan.zone });
    if (!res.ok) { await aiSay(`${eName} 直接上菜失败：${res.message || ''}`, 420); return false; }
    await aiDescribeServe(eName, res, target, ing.name, ing.baseVal || 0);
    return true;
  }
  if (plan.type === 'cook') {
    const { cw, ings, recipe } = plan;
    for (const ing of ings) {
      const res = await aiDispatch({ type: 'STAGE_INGREDIENT', cardUid: ing.uid, cwId: cw.id });
      if (!res.ok) { await aiSay(`${eName} 入锅失败：${res.message || ''}`, 420); return false; }
    }
    await aiSay(`${eName} 将${ings.map(i => `【${i.name}】`).join('')}放入【${cw.name}】。`, 600);
    if (state.gameOver) return true;
    let cookRes = recipe
      ? await aiDispatch({ type: 'COOK_WITH_RECIPE', cwId: cw.id, recipeId: recipe.id })
      : await aiDispatch({ type: 'COOK', cwId: cw.id });
    if (!cookRes.ok && recipe) {
      // 菜谱卡状态变化导致融合失败时退回普通烹饪
      cookRes = await aiDispatch({ type: 'COOK', cwId: cw.id });
    }
    if (!cookRes.ok) { await aiSay(`${eName} 烹饪失败：${cookRes.message || ''}`, 420); return false; }
    if (cookRes.dish) {
      const dish = cookRes.dish;
      await aiSay(recipe
        ? `${eName} 用菜谱卡融合出${dish.name}（美味${dish.total}）！`
        : `${eName} 使用【${cw.name}】烹饪出了${dish.name}（美味${dish.total}）！`, 760);
    }
    return true;
  }
  return false;
}

function aiCanUseHeroSkill() {
  const p = aiSeat();
  const sk = p.hero && p.hero.skill;
  if (!sk || p.skillCooldown > 0) return false;
  const stage = state.enemy.stage;
  if (stage === 1) return !state.shared.hall.some(c => c.isVagabond);
  if (stage === 2) return !state.players[0].hallHalved;
  if (stage === 3) return true;
  if (stage === 4) return state.players[0].cookware.some(cw => cw.frozen === 0 && !cw.dish);
  if (stage === 5) return state.shared.hall.some(c => !c.isVagabond) && p.reservedCustomers.length < 3;
  return true;
}

async function aiUseHeroSkill(eName) {
  const p = aiSeat();
  const sk = p.hero && p.hero.skill;
  if (!sk) return false;
  const res = await aiDispatch({ type: 'HERO_SKILL' });
  if (!res.ok) return false;
  await aiSay(`${eName} 发动了专属技能【${sk.name}】！`, 760);
  return true;
}

function aiFindPreCookPlan() {
  const p = aiSeat();
  const cw = p.cookware.filter(x => !x.frozen && !x.rested && !x.dish && x.staged.length === 0)
    .sort((a, b) => a.cost - b.cost)[0];
  if (!cw) return null;
  const safe = p.hand.filter(c => c.kind === 'ingredient' && c.costType !== 'discard'
    && !c.rawPoison && !(c.rawPoisonChance > 0))
    .sort((a, b) => aiIngredientValue(b) - aiIngredientValue(a))
    .slice(0, 5);
  if (!safe.length) return null;
  const combos = aiBuildCombos(safe, Math.min(cw.cap, 2));
  let best = null;
  for (const ings of combos) {
    const uidSet = new Set(ings.map(x => x.uid));
    const cost = ings.reduce((s, x) => s + (x.cost || 0), 0) + cw.cost;
    if (aiMaxStamina(uidSet) < cost) continue;
    const dish = Engine.evaluateCookGroup(state, AI_SEAT, ings, cw);
    if (dish.isPoison) continue;
    const value = ings.reduce((s, x) => s + aiIngredientValue(x), 0);
    if (!best || value > best.value) {
      const recipe = aiChooseRecipe(ings);
      best = { type: 'cook', cw, ings, recipe, neededSta: cost, protectedUids: uidSet, value };
    }
  }
  return best;
}

async function aiFallbackTurn(eName) {
  const p = aiSeat();
  const options = [];
  if (state.shared.hall.some(c => !c.isVagabond) && p.reservedCustomers.length < 3 && aiMaxStamina() >= 1) options.push('reserve', 'reserve');
  if (state.shared.customerDeck.length > 0 && aiMaxStamina() >= 1) options.push('refresh');
  const ability = p.hand.find(c => c.kind === 'ability' && c.id !== 'meditate'
    && aiMaxStamina(new Set([c.uid])) >= (c.cost || 0));
  if (ability) options.push('ability');
  const pre = aiFindPreCookPlan();
  if (pre) options.push('prestage', 'prestage');
  options.push('save');

  const choice = options[Math.floor(Math.random() * options.length)];
  if (choice === 'reserve') {
    await aiEnsureStamina(1);
    if (aiSeat().stamina >= 1) {
      const cands = state.shared.hall.filter(c => !c.isVagabond).sort((a, b) => aiEffTraffic(b) - aiEffTraffic(a));
      if (cands.length) {
        const target = cands[0];
        const name = target.name, traf = aiEffTraffic(target);
        const res = await aiDispatch({ type: 'RESERVE_CUSTOMER', targetUid: target.uid });
        if (res.ok) await aiSay(`${eName} 花费 1⚡ 预约了【${name}】（客流${traf}），防止被你抢走！`, 780);
      }
    }
  } else if (choice === 'refresh') {
    await aiEnsureStamina(1);
    if (aiSeat().stamina >= 1 && state.shared.customerDeck.length > 0) {
      const res = await aiDispatch({ type: 'REFRESH_HALL' });
      if (res.ok) await aiSay(`${eName} 嫌大厅客人太弱，花费 1⚡ 刷新了大厅！`, 780);
    }
  } else if (choice === 'ability' && ability) {
    await aiEnsureStamina(ability.cost || 0, new Set([ability.uid]));
    if (aiSeat().stamina >= (ability.cost || 0)) {
      const res = await aiDispatch({ type: 'PLAY_ABILITY', cardUid: ability.uid });
      if (res.ok) {
        await aiSay(`${eName} 发动了【${ability.name}】！`, 680);
        await aiServeReadyDishes(eName);
      }
    }
  } else if (choice === 'prestage' && pre) {
    await aiEnsureStamina(pre.neededSta, pre.protectedUids);
    if (aiSeat().stamina >= pre.neededSta) {
      const ok = await aiExecutePlan(pre, eName);
      if (ok) await aiServeReadyDishes(eName);
    }
  } else {
    await aiSay(`${eName} 暂时按兵不动，保留手牌蓄势待发。`, 650);
  }
}

async function runAiMainTurn(eName) {
  // 1) 先把上一回合留在锅里的菜肴端出去
  await aiServeReadyDishes(eName);
  if (state.gameOver) return;

  let plan = aiGeneratePlans()[0] || null;
  const p = aiSeat();
  const sk = p.hero && p.hero.skill;
  const stage = state.enemy.stage;
  let wantSkill = aiCanUseHeroSkill() && Math.random() < (stage === 2 ? 0.6 : 0.72);
  if (wantSkill) {
    const skillCost = sk ? (sk.cost || 0) : 0;
    const protectedSet = plan ? plan.protectedUids : new Set();
    const needed = skillCost + (plan ? plan.neededSta : 0);
    if (aiMaxStamina(protectedSet) < needed) wantSkill = false;
  }

  if (wantSkill) {
    const skillCost = sk ? (sk.cost || 0) : 0;
    await aiEnsureStamina(skillCost + (plan ? plan.neededSta : 0), plan ? plan.protectedUids : new Set());
    if (await aiUseHeroSkill(eName)) {
      if (state.gameOver) return;
      // 专属技能会改变大厅/厨具，重新规划
      plan = aiGeneratePlans()[0] || null;
    }
  }

  if (plan) {
    await aiEnsureStamina(plan.neededSta, plan.protectedUids);
    if (aiSeat().stamina >= plan.neededSta && !state.gameOver) {
      const ok = await aiExecutePlan(plan, eName);
      if (!state.gameOver) await aiServeReadyDishes(eName);
      if (!ok && !state.gameOver) await aiFallbackTurn(eName);
    } else {
      await aiFallbackTurn(eName);
    }
  } else {
    await aiFallbackTurn(eName);
  }
}

/**
 * 巴鲁克第 2 个教学回合（玩家结束回合后触发）：演示刷新大厅 / 备菜 / 烹饪 / 上菜。
 * 这是教学脚本，允许直接编排场面；正常 AI 回合不会走这里。
 */
async function runBarukTurn2Script(eName) {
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

  // 正常结束回合：由引擎切换到玩家并执行玩家准备阶段
  if (!state.gameOver) await aiDispatch({ type: 'END_TURN' });

  await playVN([
    { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', text: '“可恶，刷完还是没有满意的贵宾……算了，随手做道菜拿个凑数的吧。”' },
    { side: 'player', name: '你 · 见习厨师', avatar: '👨‍🍳', text: '“太好了！我提前把【微服大小姐】预约了下来！现在把刚出锅的《月光葱爆肉》端给她，就赢定啦！”' }
  ]);
  state.activeMidTab = 'owned';
  state.coachIdx = 18;
  render();
}

async function runEnemyTurn(endRes = null) {
  const eName = state.enemy.name;

  if (state.isScriptedTut && state.tutPhase === 1) {
    await runBarukTurn2Script(eName);
    return;
  }

  if (endRes && endRes.drawn > 0) {
    SFX.click();
    await pokeSay(`${eName} 抽了 ${endRes.drawn} 张牌！`, 520);
  }

  if (!state.gameOver) await runAiMainTurn(eName);

  if (!state.gameOver) {
    await pokeSay(`${eName} 选择了结束回合。`, 580);
    await aiDispatch({ type: 'END_TURN' });
  }
}

/**
 * 巴鲁克第 1 个教学回合：玩家喂饱【饥饿的旅人】后立即触发，
 * 演示烹饪与上菜，并把教学用的第二手牌/大厅交给玩家。
 */
async function runBarukTurn1Script() {
  state.tutPhase = 1;
  state.tutorialStep = 1;
  state.isEnemyActing = true;
  render();

  await playVN([
    { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', text: '“切！你的食材真是羸弱！光靠生吃小番茄可赢不了！”' },
    { side: 'enemy', name: '巴鲁克 · 暗巷酸汤摊主', avatar: '🧔', text: '“真正的厨师就得讲究烹饪！把食材放进厨具煮熟，不仅美味度暴涨，还能触发秘密食谱加成。”' }
  ]);
  state.hall.push({ uid: 'tut_c_gourmet', id: 'c_gourmet', name: '挑剔老饕', icon: '🧐', traffic: 7, satiety: 2, req: 5, gold: 20, eaten: 0, fedDelic: 0, effect: '无。', flavorText: '只吃热锅现做的佳肴。' });
  SFX.click();
  render();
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

  // 把教学用的第二手牌 / 大厅交给玩家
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
  state.coachIdx = 4;
  showToast('🎯 跟随黄色高亮框完成操作！', 'amber');
  render();
}
