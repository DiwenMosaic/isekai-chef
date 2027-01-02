/**
 * YGOCore 风格对称双端规则内核（零 DOM 依赖，可直接跑在 Node.js 权威 PVP 服务器）
 *
 * 固定可响应时点（Timing Windows）：
 *   - onPlay          能力卡发动
 *   - onStage         食材入锅
 *   - onCalcCook      烹饪评分/毒性/延迟效果计算
 *   - onCooked        菜肴出锅完成后
 *   - onCalcRawServe  直接生吃上菜判定（毒、不占饱腹等）
 *   - onServed        上菜结算后（菜肴/食材自身 + 厨具特性）
 *   - onAcquired      顾客被满足加入拥有席时
 *   - onRest          已拥有顾客休息发动专属技能
 *   - onAura          常驻光环修正（例如大厅流浪汉减半）
 *   - onTurnStart     回合开始
 *   - onTurnEnd       回合结束
 *   - cookwareSkill   厨具主动技能（休息发动）
 *   - cookwareServed  用该厨具烹饪的菜肴上菜后（如秘银砂锅抽牌）
 *   - chain           预留：对手行动时的连锁/反制响应队列
 */
(function (root) {
  const ChefGame = root.ChefGame = root.ChefGame || {};

  function getPools() {
    return ChefGame.buildCardPools();
  }

  function findTemplate(cardLike) {
    if (!cardLike) return null;
    if (cardLike.code && ChefGame.cardMap[cardLike.code]) return ChefGame.cardMap[cardLike.code];
    if (cardLike.id) return ChefGame.cardList.find(c => c.id === cardLike.id) || null;
    return null;
  }

  function cloneCardInstance(template, uid) {
    return {
      ...template,
      uid,
      // 保留钩子引用与匹配函数，不随浅拷贝丢失
      effects: template.effects || [],
      match: template.match
    };
  }

  // ==================== DETERMINISTIC SEEDED RNG ====================
  function nextRng(gameState) {
    const shared = gameState.shared;
    let t = (shared.rngState = (shared.rngState + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function shuffleArr(gameState, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(nextRng(gameState) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function nextUid(gameState, prefix = 'u') {
    gameState.shared.uidCounter += 1;
    return `${prefix}_${gameState.shared.uidCounter}`;
  }

  // ==================== SYMMETRIC STATE CREATION ====================
  function createCookware(prefix, codes) {
    const { COOKWARE_POOL } = getPools();
    let tpls;
    if (Array.isArray(codes)) {
      tpls = codes.map(code => COOKWARE_POOL.find(c => c.code === code || c.id === code)).filter(Boolean);
    } else {
      tpls = COOKWARE_POOL.filter(c => c.starter !== false);
      if (!tpls.length) tpls = COOKWARE_POOL.slice(0, 3);
    }
    // 厨具本身就是卡牌：从 card 模板克隆，保留 effects / skillDesc / skillCost 等字段
    return tpls.slice(0, 3).map((t, i) => ({
      ...cloneCardInstance(t, `${prefix}_${t.id || i}`),
      rested: false,
      frozen: 0,
      staged: [],
      dish: null
    }));
  }

  function createSeatState(seat, hero) {
    return {
      seat,
      hero: hero || null,
      traffic: 0,
      bonusTraffic: 0,
      stamina: 0,
      gold: 0,
      deck: [],
      discard: [],
      hand: [],
      recipeDeck: [],
      ownedCustomers: [],
      reservedCustomers: [],
      cookware: createCookware(seat === 0 ? 'p' : 'e'),
      hallHalved: false,
      skillCooldown: 0,
      inHunting: false,
      huntLevel: 1,
      huntChoices: [],
      activeHuntMonster: null
    };
  }

  function buildIngredientDeck(gameState, stage) {
    const { INGREDIENT_TEMPLATES, ABILITY_TEMPLATES } = getPools();
    const cards = [];
    INGREDIENT_TEMPLATES.forEach(t => {
      for (let i = 0; i < (t.copyCount || 1); i++) {
        cards.push(cloneCardInstance(t, nextUid(gameState, 'ing')));
      }
    });
    ABILITY_TEMPLATES.forEach(t => {
      if (t.onlyStage2Plus && stage < 3) return;
      for (let i = 0; i < (t.copyCount || 1); i++) {
        cards.push(cloneCardInstance(t, nextUid(gameState, 'abi')));
      }
    });
    return shuffleArr(gameState, cards);
  }

  function buildRecipeDeck(gameState) {
    const { RECIPE_POOL } = getPools();
    const deck = [];
    RECIPE_POOL.forEach(r => {
      const copies = Math.min(2, r.maxCopies || 2);
      for (let i = 0; i < copies; i++) {
        deck.push(cloneCardInstance(r, nextUid(gameState, 'rec')));
      }
    });
    return deck;
  }

  function templateByCode(code) {
    return ChefGame.cardMap[code] || (ChefGame.cardList || []).find(c => c.code === code || c.id === code) || null;
  }

  function buildMainDeckFromCodes(gameState, codes) {
    const deck = [];
    (codes || []).forEach(code => {
      const t = templateByCode(code);
      if (!t || (t.category !== 'ingredient' && t.category !== 'ability')) return;
      deck.push(cloneCardInstance(t, nextUid(gameState, t.category === 'ability' ? 'abi' : 'ing')));
    });
    return shuffleArr(gameState, deck);
  }

  function buildRecipeDeckFromCodes(gameState, codes) {
    const deck = [];
    (codes || []).forEach(code => {
      const t = templateByCode(code);
      if (!t || t.category !== 'recipe') return;
      deck.push(cloneCardInstance(t, nextUid(gameState, 'rec')));
    });
    return deck;
  }

  function buildCustomerDeck(gameState, stage) {
    const { CUSTOMER_POOL, VAGABOND_CARD } = getPools();
    const deck = [];
    const huntingUnlocked = stage >= 3;
    CUSTOMER_POOL.forEach(c => {
      if (c.requiresHunting && !huntingUnlocked) return;
      const copies = c.traffic <= 11 ? 2 : 1;
      for (let i = 0; i < copies; i++) {
        deck.push({ ...cloneCardInstance(c, nextUid(gameState, 'cus')), rested: false, eaten: 0, fedDelic: 0 });
      }
    });
    if (stage !== 1 && VAGABOND_CARD) {
      deck.push({ ...cloneCardInstance(VAGABOND_CARD, nextUid(gameState, 'cus')), rested: false, eaten: 0, fedDelic: 0 });
    }
    return shuffleArr(gameState, deck);
  }

  function initGameState(targetState, opts = {}) {
    const stage = opts.stage || 1;
    const winGoal = opts.winGoal || (stage === 1 ? 15 : 40);
    const seed = (opts.seed !== undefined ? opts.seed : Date.now()) >>> 0;
    const heroes = opts.heroes || [null, null];

    targetState.shared = {
      stage,
      winGoal,
      turn: 1,
      activeSeat: 0,
      gameOver: false,
      winnerSeat: null,
      huntingUnlocked: stage >= 3,
      rngState: seed,
      uidCounter: opts.uidStart || 1,
      hall: [],
      customerDeck: [],
      chainQueue: [],
      logs: []
    };
    targetState.players = [
      createSeatState(0, heroes[0]),
      createSeatState(1, heroes[1])
    ];
    const loadouts = Array.isArray(opts.loadouts) ? opts.loadouts : [];
    const applyLoadout = (seat, p) => {
      const lo = loadouts[seat] || null;
      p.deck = (lo && Array.isArray(lo.mainDeck))
        ? buildMainDeckFromCodes(targetState, lo.mainDeck)
        : buildIngredientDeck(targetState, stage);
      p.recipeDeck = (lo && Array.isArray(lo.recipeDeck))
        ? buildRecipeDeckFromCodes(targetState, lo.recipeDeck)
        : buildRecipeDeck(targetState);
      p.cookware = createCookware(seat === 0 ? 'p' : 'e', lo && Array.isArray(lo.cookware) ? lo.cookware : undefined);
    };
    applyLoadout(0, targetState.players[0]);
    applyLoadout(1, targetState.players[1]);
    targetState.shared.customerDeck = buildCustomerDeck(targetState, stage);
    return targetState;
  }

  function createGameState(opts = {}) {
    return initGameState({}, opts);
  }

  // ==================== SYMMETRIC HELPERS ====================
  function oppOf(seat) { return seat === 0 ? 1 : 0; }
  function getSeat(gs, seat) { return gs.players[seat]; }
  function isInHall(gs, c) { return !!c && gs.shared.hall.some(hc => hc.uid === c.uid); }
  function remReqOf(c) { return Math.max(0, (c.req || 0) - (c.fedDelic || 0)); }

  function addEngineLog(gs, msg, type = 'info') {
    gs.shared.logs.unshift({ msg, type, turn: gs.shared.turn });
    if (gs.shared.logs.length > 80) gs.shared.logs.pop();
  }

  function drawCards(gs, seat, n) {
    const p = getSeat(gs, seat);
    let drawn = 0;
    for (let i = 0; i < n; i++) {
      if (p.deck.length === 0) {
        const recyclable = p.discard.filter(c => !c.isRecipeCard);
        const stayedRecipes = p.discard.filter(c => c.isRecipeCard);
        if (recyclable.length === 0) break;
        const reshuffled = shuffleArr(gs, recyclable);
        p.deck.push(...reshuffled);
        p.discard.length = 0;
        p.discard.push(...stayedRecipes);
      }
      const c = p.deck.pop();
      if (c) { p.hand.push(c); drawn++; }
    }
    return drawn;
  }

  function refillHall(gs) {
    while (gs.shared.hall.length < 6 && gs.shared.customerDeck.length > 0) {
      gs.shared.hall.push(gs.shared.customerDeck.pop());
    }
  }

  function recalcTraffic(gs) {
    gs.players.forEach(p => {
      p.traffic = p.ownedCustomers.reduce((s, c) => s + (c.traffic || 0), 0) + (p.bonusTraffic || 0);
    });
  }

  function checkWinner(gs) {
    recalcTraffic(gs);
    if (gs.players[0].traffic >= gs.shared.winGoal) {
      gs.shared.gameOver = true;
      gs.shared.winnerSeat = 0;
      return 0;
    }
    if (gs.players[1].traffic >= gs.shared.winGoal) {
      gs.shared.gameOver = true;
      gs.shared.winnerSeat = 1;
      return 1;
    }
    return null;
  }

  function resetPartialFeeding(gs) {
    let cleared = 0;
    const wipe = (c) => {
      if ((c.eaten || 0) > 0 || (c.fedDelic || 0) > 0) {
        c.eaten = 0; c.fedDelic = 0;
        c.pendingTraffic = 0; c.pendingGold = 0; c.pendingDoubleGold = false; c.pendingHallBuff = 0;
        cleared++;
      }
    };
    gs.shared.hall.forEach(wipe);
    gs.players.forEach(p => p.reservedCustomers.forEach(wipe));
    if (cleared > 0) addEngineLog(gs, `回合结束：${cleared} 位未满足顾客的饱腹与美味进度已清零。`);
  }

  function damageMonster(gs, seat, amt, emit) {
    const p = getSeat(gs, seat);
    const m = p.activeHuntMonster;
    if (!m) return { hit: false, defeated: false, monster: null };
    m.dmg = (m.dmg || 0) + amt;
    if (m.dmg >= m.hp) {
      const tpl = findTemplate(m) || m;
      const loot = { ...cloneCardInstance(tpl, nextUid(gs, 'loot')), kind: 'ingredient', cost: 0, costType: 'stamina', isLoot: true };
      p.hand.push(loot);
      p.activeHuntMonster = null;
      p.huntChoices = [];
      emit({ type: 'hunt_win', seat, monster: m, loot, msg: `讨伐成功！获得【${m.name}】！` });
      return { hit: true, defeated: true, monster: m, loot };
    }
    emit({ type: 'hunt_hit', seat, monster: m, msg: `命中 ${m.name}（${m.dmg}/${m.hp}）` });
    return { hit: true, defeated: false, monster: m };
  }

  // ==================== SAFE CONTEXT API FOR CARD EFFECTS ====================
  function makeEffectContext(gs, seat, resolver, emit, extra = {}) {
    const p = getSeat(gs, seat);
    const opp = getSeat(gs, oppOf(seat));
    const emitEvent = emit || (() => {});
    const choose = async (req) => {
      if (resolver && typeof resolver.choose === 'function') {
        return await resolver.choose(seat, req);
      }
      return req.options ? req.options[0] : null;
    };

    const ctx = {
      seat,
      oppSeat: oppOf(seat),
      player: p,
      opponent: opp,
      shared: gs.shared,
      rng: () => nextRng(gs),
      draw: (targetSeat, n) => {
        const s = targetSeat !== undefined ? targetSeat : seat;
        const cnt = drawCards(gs, s, n);
        if (cnt > 0) emitEvent({ type: 'effect', seat: s, msg: `抽了 ${cnt} 张牌` });
        return cnt;
      },
      gainStamina: (targetSeat, n) => {
        const s = targetSeat !== undefined ? targetSeat : seat;
        getSeat(gs, s).stamina += n;
        emitEvent({ type: 'effect', seat: s, msg: `获得 ${n} 精力` });
      },
      addGold: (targetSeat, n) => {
        const s = targetSeat !== undefined ? targetSeat : seat;
        getSeat(gs, s).gold += n;
        emitEvent({ type: 'effect', seat: s, msg: `获得 ${n} 资金` });
      },
      addTrafficBonus: (targetSeat, n) => {
        const s = targetSeat !== undefined ? targetSeat : seat;
        getSeat(gs, s).bonusTraffic += n;
        emitEvent({ type: 'effect', seat: s, msg: `额外客流量 +${n}` });
      },
      buffHallTraffic: (n) => {
        gs.shared.hall.forEach(hc => { if (!hc.isVagabond) hc.traffic += n; });
        emitEvent({ type: 'effect', seat, msg: `大厅顾客客流量 +${n}` });
      },
      buffRandomHallCustomer: (n) => {
        const pool = gs.shared.hall.filter(hc => !hc.isVagabond);
        if (!pool.length) return null;
        const t = pool[Math.floor(nextRng(gs) * pool.length)];
        t.traffic += n;
        emitEvent({ type: 'effect', seat, msg: `【${t.name}】客流量 +${n}` });
        return t;
      },
      purgeHallVagabonds: () => {
        const before = gs.shared.hall.length;
        gs.shared.hall = gs.shared.hall.filter(c => !c.isVagabond);
        if (gs.shared.hall.length < before) {
          refillHall(gs);
          emitEvent({ type: 'effect', seat, msg: '弃掉大厅所有流浪汉' });
        }
      },
      searchDeckRandom: (targetSeat, predicate, fallbackDraw = 0) => {
        const s = targetSeat !== undefined ? targetSeat : seat;
        const tp = getSeat(gs, s);
        const matches = tp.deck.filter(predicate);
        if (matches.length) {
          const picked = matches[Math.floor(nextRng(gs) * matches.length)];
          tp.deck = tp.deck.filter(x => x.uid !== picked.uid);
          tp.hand.push(picked);
          emitEvent({ type: 'effect', seat: s, msg: `从牌组将【${picked.name}】加入手牌` });
          return picked;
        }
        if (fallbackDraw > 0) drawCards(gs, s, fallbackDraw);
        return null;
      },
      searchDeckTopPick: async (targetSeat, topN, predicate, title, fallbackDraw = 1) => {
        const s = targetSeat !== undefined ? targetSeat : seat;
        const tp = getSeat(gs, s);
        const candidates = tp.deck.slice(-topN).filter(predicate);
        if (!candidates.length) {
          if (fallbackDraw > 0) {
            drawCards(gs, s, fallbackDraw);
            emitEvent({ type: 'effect', seat: s, msg: `未找到符合条件的牌，改为抽 ${fallbackDraw} 张牌` });
          }
          return null;
        }
        const picked = await choose({ kind: 'card', title, options: candidates });
        if (picked) {
          tp.deck = tp.deck.filter(x => x.uid !== picked.uid);
          tp.hand.push(picked);
          emitEvent({ type: 'effect', seat: s, msg: `将【${picked.name}】加入手牌` });
        }
        return picked;
      },
      discoverCustomers: async (targetSeat, count, title) => {
        const s = targetSeat !== undefined ? targetSeat : seat;
        const ch = [];
        for (let i = 0; i < count && gs.shared.customerDeck.length; i++) {
          ch.push(gs.shared.customerDeck.pop());
        }
        if (!ch.length) return null;
        const picked = await choose({ kind: 'customer', title, options: ch });
        const chosen = picked || ch[0];
        ch.forEach(c => { if (c.uid !== chosen.uid) gs.shared.customerDeck.unshift(c); });
        if (gs.shared.hall.length >= 6) gs.shared.hall.pop();
        gs.shared.hall.push(chosen);
        emitEvent({ type: 'effect', seat: s, msg: `招徕了【${chosen.name}】进入大厅` });
        return chosen;
      },
      dealHuntDamage: (targetSeat, amt) => {
        const s = targetSeat !== undefined ? targetSeat : seat;
        const tp = getSeat(gs, s);
        if (!tp.activeHuntMonster) return false;
        damageMonster(gs, s, amt, emitEvent);
        return true;
      },
      unfreezeCookware: (targetSeat) => {
        const s = targetSeat !== undefined ? targetSeat : seat;
        const fz = getSeat(gs, s).cookware.find(cw => cw.frozen > 0);
        if (fz) {
          fz.frozen = 0;
          emitEvent({ type: 'effect', seat: s, msg: `解除【${fz.name}】的冻结` });
          return fz;
        }
        return null;
      },
      addVagabondToHall: () => {
        const { VAGABOND_CARD } = getPools();
        if (!VAGABOND_CARD) return null;
        if (gs.shared.hall.some(c => c.isVagabond)) return null;
        if (gs.shared.hall.length >= 6) gs.shared.hall.pop();
        const v = { ...cloneCardInstance(VAGABOND_CARD, nextUid(gs, 'cus')), rested: false, eaten: 0, fedDelic: 0 };
        gs.shared.hall.unshift(v);
        emitEvent({ type: 'effect', seat, msg: '将【流浪汉】加入了大厅' });
        return v;
      },
      summonCustomerFromDeck: () => {
        if (!gs.shared.customerDeck.length) return null;
        if (gs.shared.hall.length >= 6) gs.shared.hall.pop();
        const newCus = gs.shared.customerDeck.pop();
        gs.shared.hall.push(newCus);
        emitEvent({ type: 'effect', seat, msg: `拉来 1 位新顾客【${newCus.name}】进入大厅` });
        return newCus;
      },
      recallDiscardIngredientAndCook: async (cookware) => {
        const cw = cookware || (extra && extra.cookware);
        if (!cw) return null;
        const ings = p.discard.filter(c => c.kind === 'ingredient');
        if (!ings.length) return null;
        let picked = null;
        if (resolver && typeof resolver.choose === 'function') {
          picked = await resolver.choose(seat, {
            kind: 'card',
            title: `${extra && extra.cookware ? extra.cookware.name : '厨具'} · 从弃牌堆召回 1 张食材`,
            options: ings
          });
        } else {
          picked = ings[0];
        }
        if (!picked) return null;
        p.discard = p.discard.filter(c => c.uid !== picked.uid);
        cw.dish = evaluateCookGroup(gs, seat, [picked], cw);
        cw.staged = [];
        await runCardTiming(gs, picked, 'onCooked', seat, resolver, emitEvent, { cookware: cw, dish: cw.dish });
        emitEvent({ type: 'effect', seat, msg: `召回【${picked.name}】并直接烹饪出${cw.dish.name}（美味${cw.dish.total}）` });
        return cw.dish;
      },
      grantWildMonsterToHand: (targetSeat, levels = [1, 2]) => {
        const { MONSTER_POOLS } = getPools();
        const pool = levels.flatMap(lv => MONSTER_POOLS[lv] || []);
        if (!pool.length) return null;
        const m = pool[Math.floor(nextRng(gs) * pool.length)];
        const loot = { ...cloneCardInstance(m, nextUid(gs, 'loot')), kind: 'ingredient', cost: 0, costType: 'stamina', isLoot: true };
        getSeat(gs, targetSeat !== undefined ? targetSeat : seat).hand.push(loot);
        emitEvent({ type: 'effect', seat: targetSeat !== undefined ? targetSeat : seat, msg: `捕获了【${m.name}】加入手牌` });
        return loot;
      },
      freezeOpponentCookware: (targetSeat) => {
        const oppP = getSeat(gs, oppOf(targetSeat !== undefined ? targetSeat : seat));
        const idle = oppP.cookware.filter(cw => cw.frozen === 0 && !cw.dish);
        const pick = idle[0] || oppP.cookware[0];
        if (pick) {
          pick.frozen = 1;
          emitEvent({ type: 'effect', seat, msg: `冻结了对手的【${pick.name}】1回合` });
          return pick;
        }
        return null;
      },
      stealHighestHallCustomerToReserve: (targetSeat) => {
        const s = targetSeat !== undefined ? targetSeat : seat;
        const tp = getSeat(gs, s);
        if (tp.reservedCustomers.length >= 3) return null;
        const cands = gs.shared.hall.filter(c => !c.isVagabond).sort((a, b) => getEffectiveTraffic(gs, b, s) - getEffectiveTraffic(gs, a, s));
        if (!cands.length) return null;
        const taken = cands[0];
        gs.shared.hall = gs.shared.hall.filter(c => c.uid !== taken.uid);
        tp.reservedCustomers.push(taken);
        emitEvent({ type: 'effect', seat: s, msg: `将【${taken.name}】划入了预约席` });
        return taken;
      },
      choose,
      log: (msg, type = 'info') => addEngineLog(gs, msg, type),
      toast: (msg, tone = 'amber') => emitEvent({ type: 'toast', seat, msg, tone }),
      ...extra
    };
    return ctx;
  }

  // 执行单张卡在某个固定时点上的所有钩子
  async function runCardTiming(gs, card, timing, seat, resolver, emit, extra = {}) {
    const tpl = findTemplate(card) || card;
    const hooks = (tpl && Array.isArray(tpl.effects)) ? tpl.effects.filter(h => h.timing === timing) : [];
    if (!hooks.length) return;
    const ctx = makeEffectContext(gs, seat, resolver, emit, { card: tpl, cardInstance: card, ...extra });
    for (const h of hooks) {
      if (typeof h.condition === 'function' && !h.condition(ctx)) continue;
      if (h.optional && resolver && typeof resolver.confirm === 'function') {
        const ok = await resolver.confirm(seat, { title: `是否发动【${tpl.name}】？`, desc: h.desc || tpl.effect, card: tpl });
        if (!ok) continue;
      }
      if (typeof h.apply === 'function') await h.apply(ctx);
    }
  }

  function runCardTimingSync(gs, card, timing, seat, extra = {}) {
    const tpl = findTemplate(card) || card;
    const hooks = (tpl && Array.isArray(tpl.effects)) ? tpl.effects.filter(h => h.timing === timing) : [];
    if (!hooks.length) return;
    const ctx = makeEffectContext(gs, seat, null, () => {}, { card: tpl, cardInstance: card, ...extra });
    for (const h of hooks) {
      if (typeof h.condition === 'function' && !h.condition(ctx)) continue;
      if (typeof h.apply === 'function') h.apply(ctx);
    }
  }

  // ==================== AURA CALCULATION (e.g. Vagabond) ====================
  function getEffectiveTraffic(gs, customer, seat = 0) {
    if (!customer || customer.isVagabond) return 0;
    const mod = { traffic: customer.traffic, halved: false };
    const inHall = isInHall(gs, customer);
    // 执行全场所有顾客光环（onAura 时点，如流浪汉）
    gs.shared.hall.forEach(source => {
      runCardTimingSync(gs, source, 'onAura', seat, {
        source,
        target: customer,
        inHall,
        halve: () => { mod.halved = true; }
      });
    });
    // 回合状态减半光环（例如卡修专属技能铁锅噪响）
    const p = getSeat(gs, seat);
    if (p && p.hallHalved && inHall) mod.halved = true;
    return mod.halved ? Math.ceil(mod.traffic / 2) : mod.traffic;
  }

  // ==================== COOKING & RECIPE MATCHING ====================
  function evaluateCookGroup(gs, seat, ingredients, cw) {
    let baseSum = 0, bonusSum = 0, synergyBonus = 0;
    let isPoison = false, poisonSrc = '';
    const triggers = [];
    const deferredAfterServe = [];

    ingredients.forEach(ing => {
      baseSum += ing.baseVal || 0;
      bonusSum += ing.cookBonus || 0;
    });

    const helper = {
      ingredients: ingredients.slice(),
      cookware: cw,
      hasTag: (tag) => ingredients.some(i => (i.tags || []).includes(tag)),
      countTag: (tag) => ingredients.filter(i => (i.tags || []).includes(tag)).length,
      hasFlavor: (flv) => ingredients.some(i => i.flavor === flv),
      addBonus: (amt, label) => {
        synergyBonus += amt;
        if (label) triggers.push(label);
      },
      setPoison: (src) => {
        isPoison = true;
        poisonSrc = src || '毒菜';
      },
      onAfterServe: (fn, label) => {
        deferredAfterServe.push({ fn, label });
      }
    };

    ingredients.forEach(ing => {
      runCardTimingSync(gs, ing, 'onCalcCook', seat, helper);
    });

    const cookwareBonus = cw ? cw.cookBonus : 0;
    return {
      name: '《美味佳肴》',
      recipeId: null,
      recipeCode: null,
      total: baseSum + bonusSum + cookwareBonus + synergyBonus,
      isPoison,
      poisonSrc,
      ingredients: ingredients.slice(),
      cookwareId: cw ? cw.id : null,
      deferredAfterServe,
      triggers
    };
  }

  function getMatchingRecipes(gs, seat, ingredients) {
    const p = getSeat(gs, seat);
    if (!ingredients || !ingredients.length || !p || !p.recipeDeck.length) return [];
    const { RECIPE_POOL } = getPools();
    return RECIPE_POOL.filter(r => p.recipeDeck.some(rc => rc.id === r.id) && typeof r.match === 'function' && r.match(ingredients));
  }

  function getActivatableRecipeOptions(gs, seat = 0) {
    const p = getSeat(gs, seat);
    const options = [];
    if (!p) return options;
    p.cookware.forEach(cw => {
      if (cw.frozen > 0) return;
      if (!cw.rested && !cw.dish && cw.staged.length > 0) {
        const matches = getMatchingRecipes(gs, seat, cw.staged);
        const discardNeeded = cw.staged.filter(i => i.costType === 'discard').length;
        matches.forEach(recipe => {
          options.push({
            cw, recipe, mode: 'cook',
            canAfford: p.stamina >= cw.cost && p.hand.length >= discardNeeded,
            staminaCost: cw.cost
          });
        });
      } else if (cw.dish && !cw.dish.recipeId) {
        const matches = getMatchingRecipes(gs, seat, cw.dish.ingredients);
        matches.forEach(recipe => {
          options.push({ cw, recipe, mode: 'upgrade', canAfford: true, staminaCost: 0 });
        });
      }
    });
    return options;
  }

  function applyRecipeCardToDish(dish, recipeCard) {
    const triggers = (dish.triggers || []).slice();
    triggers.unshift(`【${recipeCard.name}】${recipeCard.bonus}`);
    return {
      ...dish,
      name: `《${recipeCard.name}》`,
      recipeId: recipeCard.id,
      recipeCode: recipeCard.code,
      total: dish.total + (recipeCard.bonusDelic || 0),
      recipeCard,
      triggers
    };
  }

  // ==================== CHAIN / RESPONSE QUEUE (FUTURE COUNTERS) ====================
  function enqueueChainEvent(gs, event) {
    gs.shared.chainQueue.push(event);
  }
  async function resolveChainQueue(gs, resolver, emit) {
    while (gs.shared.chainQueue.length > 0) {
      const ev = gs.shared.chainQueue.shift();
      // 预留：未来支持对手陷阱/反制卡响应时点（onResponse）
      if (ev && typeof ev.onResolve === 'function') await ev.onResolve();
    }
  }

  // ==================== UNIFIED ACTION DISPATCH ====================
  async function dispatch(gs, action, resolver = null) {
    if (!action || typeof action.type !== 'string') return { ok: false, error: 'INVALID_ACTION' };
    if (gs.shared.gameOver && action.type !== 'RESET') return { ok: false, error: 'GAME_OVER' };
    const seat = action.seat ?? gs.shared.activeSeat ?? 0;
    const p = getSeat(gs, seat);
    if (!p) return { ok: false, error: 'INVALID_SEAT' };
    // 权威校验：只有当前行动座位可以执行动作（PVP 服务端同样依赖这一条）
    if (seat !== gs.shared.activeSeat) {
      return { ok: false, error: 'NOT_YOUR_TURN', message: '当前不是该座位的行动回合' };
    }

    const events = [];
    const emit = (ev) => {
      events.push(ev);
      if (resolver && typeof resolver.onEvent === 'function') resolver.onEvent(ev);
    };
    const fail = (msg, code = 'ILLEGAL') => ({ ok: false, error: code, message: msg, events });

    switch (action.type) {
      case 'DISCARD_FOR_STAMINA': {
        const card = p.hand.find(c => c.uid === action.cardUid && c.kind === 'ingredient');
        if (!card) return fail('未找到可弃置的食材');
        p.hand = p.hand.filter(c => c.uid !== card.uid);
        p.discard.push(card);
        p.stamina += 2;
        addEngineLog(gs, `${seat === 0 ? '' : `[敌方] `}弃置【${card.name}】，获得 2 精力。`, seat === 0 ? 'info' : 'enemy');
        emit({ type: 'discard_stamina', seat, card, gain: 2, msg: `弃 1 张食材，获得 +2 精力！` });
        return { ok: true, gain: 2, card, events };
      }

      case 'PLAY_ABILITY': {
        const card = p.hand.find(c => c.uid === action.cardUid && c.kind === 'ability');
        if (!card) return fail('未找到能力卡');
        if (p.stamina < (card.cost || 0)) return fail(`需要 ${card.cost || 0} 精力！`);
        p.stamina -= (card.cost || 0);
        p.hand = p.hand.filter(c => c.uid !== card.uid);
        p.discard.push(card);
        addEngineLog(gs, `${seat === 0 ? '' : `[敌方] `}发动【${card.name}】。`, seat === 0 ? 'info' : 'enemy');
        await runCardTiming(gs, card, 'onPlay', seat, resolver, emit);
        emit({ type: 'ability_played', seat, card, msg: `发动【${card.name}】` });
        enqueueChainEvent(gs, { kind: 'PLAY_ABILITY', seat, card });
        await resolveChainQueue(gs, resolver, emit);
        return { ok: true, card, events };
      }

      case 'STAGE_INGREDIENT': {
        const card = p.hand.find(c => c.uid === action.cardUid && c.kind === 'ingredient');
        const cw = p.cookware.find(x => x.id === action.cwId);
        if (!card || !cw) return fail('未找到食材或厨具');
        if (cw.rested || cw.frozen > 0 || cw.dish) return fail(`${cw.name} 当前不可放入食材`);
        if (cw.staged.length >= cw.cap) return fail(`${cw.name} 已满！`);
        const cost = card.cost || 0;
        if (p.stamina < cost) return fail(`精力不足！需要 ${cost} 精力。`);
        p.stamina -= cost;
        p.hand = p.hand.filter(c => c.uid !== card.uid);
        cw.staged.push(card);
        await runCardTiming(gs, card, 'onStage', seat, resolver, emit, { cookware: cw });
        emit({ type: 'staged', seat, card, cw, msg: `已将【${card.name}】投入【${cw.name}】` });
        return { ok: true, card, cw, events };
      }

      case 'UNSTAGE_COOKWARE': {
        const cw = p.cookware.find(x => x.id === action.cwId);
        if (!cw || cw.dish || !cw.staged.length) return fail('锅内没有可取回的食材');
        let refund = 0;
        cw.staged.forEach(c => { refund += (c.cost || 0); p.hand.push(c); });
        p.stamina += refund;
        cw.staged = [];
        emit({ type: 'unstaged', seat, cw, refund, msg: refund > 0 ? `已取回食材并退还 ${refund}⚡` : '已取回食材' });
        return { ok: true, refund, events };
      }

      case 'COOK': {
        const cw = p.cookware.find(x => x.id === action.cwId);
        if (!cw || cw.rested || cw.frozen > 0 || cw.dish || !cw.staged.length) return fail('该厨具当前无法烹饪');
        if (p.stamina < cw.cost) return fail(`精力不足！烹饪需要 ${cw.cost} 精力。`);
        const discardNeeded = cw.staged.filter(i => i.costType === 'discard').length;
        if (p.hand.length < discardNeeded) return fail(`手牌不足！需弃置 ${discardNeeded} 张手牌。`);
        p.stamina -= cw.cost;
        for (let i = 0; i < discardNeeded; i++) {
          const d = p.hand.pop();
          if (d) p.discard.push(d);
        }
        cw.dish = evaluateCookGroup(gs, seat, cw.staged, cw);
        cw.staged = [];
        for (const ing of cw.dish.ingredients) {
          await runCardTiming(gs, ing, 'onCooked', seat, resolver, emit, { cookware: cw, dish: cw.dish });
        }
        addEngineLog(gs, `${seat === 0 ? '' : `[敌方] `}${cw.name} 烹饪出 ${cw.dish.name}，美味 ${cw.dish.total}。`, seat === 0 ? 'info' : 'enemy');
        emit({ type: 'cooked', seat, cw, dish: cw.dish, msg: cw.dish.isPoison ? `⚠️ ${cw.dish.name} 含毒！` : `出锅：${cw.dish.name}（美味 ${cw.dish.total}）` });
        return { ok: true, dish: cw.dish, events };
      }

      case 'COOK_WITH_RECIPE': {
        const cw = p.cookware.find(x => x.id === action.cwId);
        if (!cw || cw.frozen > 0) return fail('该厨具当前不可用');
        const rIdx = p.recipeDeck.findIndex(rc => rc.id === action.recipeId);
        if (rIdx < 0) return fail('菜谱卡组中已无该菜肴卡');
        const recipeTpl = findTemplate(p.recipeDeck[rIdx]) || p.recipeDeck[rIdx];
        if (!cw.dish) {
          if (cw.rested || !cw.staged.length) return fail('锅内没有食材');
          if (!recipeTpl.match || !recipeTpl.match(cw.staged)) return fail('锅内食材不符合该菜谱！');
          if (p.stamina < cw.cost) return fail(`精力不足！需要 ${cw.cost} 精力。`);
          const discardNeeded = cw.staged.filter(i => i.costType === 'discard').length;
          if (p.hand.length < discardNeeded) return fail(`手牌不足！需弃置 ${discardNeeded} 张手牌。`);
          p.stamina -= cw.cost;
          for (let i = 0; i < discardNeeded; i++) {
            const d = p.hand.pop();
            if (d) p.discard.push(d);
          }
          const baseDish = evaluateCookGroup(gs, seat, cw.staged, cw);
          cw.dish = applyRecipeCardToDish(baseDish, recipeTpl);
          cw.staged = [];
        } else {
          if (cw.dish.recipeId) return fail('该菜肴已是特殊菜谱！');
          if (!recipeTpl.match || !recipeTpl.match(cw.dish.ingredients)) return fail('食材不符合该菜谱！');
          cw.dish = applyRecipeCardToDish(cw.dish, recipeTpl);
        }
        const [consumed] = p.recipeDeck.splice(rIdx, 1);
        if (consumed) p.discard.push(consumed);
        addEngineLog(gs, `${seat === 0 ? '' : `[敌方] `}消耗菜谱卡【${recipeTpl.name}】，${cw.name} 融合出《${recipeTpl.name}》，美味 ${cw.dish.total}。`, seat === 0 ? 'info' : 'enemy');
        emit({ type: 'recipe_cooked', seat, cw, dish: cw.dish, recipe: recipeTpl, msg: `菜谱融合：《${recipeTpl.name}》美味 ${cw.dish.total}！` });
        return { ok: true, dish: cw.dish, recipe: recipeTpl, events };
      }

      case 'USE_COOKWARE_SKILL': {
        const cw = p.cookware.find(x => x.id === action.cwId);
        if (!cw || cw.rested || cw.frozen > 0 || cw.dish) return fail('该厨具技能当前不可用');
        const tpl = findTemplate(cw) || cw;
        const hasSkill = Array.isArray(tpl.effects) && tpl.effects.some(h => h.timing === 'cookwareSkill');
        if (!hasSkill) return fail('该厨具没有主动技能');
        const cost = tpl.skillCost || 0;
        if (p.stamina < cost) return fail(`精力不足！发动【${cw.name}】技能需要 ${cost} 精力。`);
        const preCtx = makeEffectContext(gs, seat, resolver, emit, { cookware: cw });
        if (typeof tpl.canUseSkill === 'function' && !tpl.canUseSkill(preCtx)) {
          return fail(tpl.skillUnavailable || '该厨具技能当前无法发动');
        }
        p.stamina -= cost;
        cw.rested = true;
        await runCardTiming(gs, cw, 'cookwareSkill', seat, resolver, emit, { cookware: cw });
        addEngineLog(gs, `${seat === 0 ? '' : `[敌方] `}发动【${cw.name}】的厨具技能。`, seat === 0 ? 'info' : 'enemy');
        emit({ type: 'cookware_skill', seat, cw, msg: `${cw.name}：${tpl.skillDesc || '发动技能'}` });
        return { ok: true, cw, events };
      }

      case 'SERVE': {
        const zone = action.zone || 'hall';
        const targetList = zone === 'hall' ? gs.shared.hall : p.reservedCustomers;
        const target = targetList.find(c => c.uid === action.targetUid);
        if (!target) return fail('未找到目标顾客');

        let cw = null, dish = null, rawIng = null;
        if (action.cwId) {
          cw = p.cookware.find(x => x.id === action.cwId && x.dish);
          if (!cw) return fail('未找到已出锅的菜肴');
          dish = cw.dish;
        } else if (action.cardUid) {
          rawIng = p.hand.find(c => c.uid === action.cardUid && c.kind === 'ingredient');
          if (!rawIng) return fail('未找到手牌食材');
        } else {
          return fail('请指定要上菜的菜肴或食材');
        }

        // 计算生吃修正（onCalcRawServe 时点：如不占饱腹、毒菜概率）
        let rawMeta = { freeSatiety: false, poison: false, poisonSrc: '' };
        if (rawIng) {
          const calc = {
            ...rawMeta,
            rng: () => nextRng(gs),
            setFreeSatiety: () => { rawMeta.freeSatiety = true; },
            setPoison: (src) => { rawMeta.poison = true; rawMeta.poisonSrc = src || rawIng.name; }
          };
          runCardTimingSync(gs, rawIng, 'onCalcRawServe', seat, calc);
        }

        const addSat = dish ? 1 : (rawMeta.freeSatiety ? 0 : 1);
        const eaten = target.eaten || 0;
        if (addSat > 0 && eaten >= target.satiety) return fail(`${target.name} 已吃饱！`);
        if (addSat > target.satiety - eaten) return fail('饱腹圈不足！');

        if (rawIng) {
          const rawStaCost = rawIng.cost || 0;
          const rawDiscardCost = rawIng.costType === 'discard' ? (rawIng.discardCost || 1) : 0;
          if (p.stamina < rawStaCost) return fail(`精力不足！需要 ${rawStaCost} 精力。`);
          if (p.hand.length - 1 < rawDiscardCost) return fail(`手牌不足！需弃置 ${rawDiscardCost} 张手牌。`);
          p.stamina -= rawStaCost;
          p.hand = p.hand.filter(c => c.uid !== rawIng.uid);
          p.discard.push(rawIng);
          for (let i = 0; i < rawDiscardCost; i++) {
            const d = p.hand.pop();
            if (d) p.discard.push(d);
          }
        } else if (dish && cw) {
          dish.ingredients.forEach(i => p.discard.push(i));
          cw.dish = null;
          cw.rested = true;
        }

        const isPoison = dish ? dish.isPoison : rawMeta.poison;
        const poisonSrc = dish ? (dish.poisonSrc || dish.name) : rawMeta.poisonSrc;
        if (isPoison) {
          if (zone === 'hall') gs.shared.hall = gs.shared.hall.filter(c => c.uid !== target.uid);
          else p.reservedCustomers = p.reservedCustomers.filter(c => c.uid !== target.uid);
          addEngineLog(gs, `${seat === 0 ? '' : `[敌方] `}因为【${poisonSrc}】中毒效果，弃掉了【${target.name}】！`, 'enemy');
          emit({ type: 'served_poison', seat, target, poisonSrc, msg: `☠️ 因为【${poisonSrc}】的中毒效果，弃掉了【${target.name}】！` });
          return { ok: true, poisoned: true, satisfied: false, events };
        }

        const totalDelic = dish ? dish.total : (rawIng.baseVal || 0);
        const servedName = dish ? dish.name : rawIng.name;

        // 触发 onServed 时点（食材/菜肴自身 + 菜谱卡 + 厨具特性 + 烹饪延迟效果）
        const serveCtxExtra = {
          target,
          dish,
          rawIng,
          // 旧规则中“上菜后客流量/资金/大厅增益”会先挂在目标顾客上，只有顾客被满足才真正结算；
          // 若顾客未满足并在回合结束被清零，这些待结算效果也一并消失。保留这一语义。
          pendingTraffic: (n) => { target.pendingTraffic = (target.pendingTraffic || 0) + n; },
          pendingGold: (n) => { target.pendingGold = (target.pendingGold || 0) + n; },
          pendingHallBuff: (n) => { target.pendingHallBuff = (target.pendingHallBuff || 0) + n; },
          markDoubleGold: () => { target.pendingDoubleGold = true; }
        };
        if (dish) {
          for (const ing of dish.ingredients) {
            await runCardTiming(gs, ing, 'onServed', seat, resolver, emit, { ...serveCtxExtra, isCooked: true, isSolo: dish.ingredients.length === 1 });
          }
          if (dish.recipeCard) {
            await runCardTiming(gs, dish.recipeCard, 'onServed', seat, resolver, emit, { ...serveCtxExtra, isCooked: true });
          }
          if (Array.isArray(dish.deferredAfterServe)) {
            const effCtx = makeEffectContext(gs, seat, resolver, emit, serveCtxExtra);
            for (const d of dish.deferredAfterServe) {
              if (typeof d.fn === 'function') await d.fn(effCtx);
            }
          }
          // 厨具卡自身的“上菜后”时点（如秘银砂锅抽牌、星辉炖锅抽牌 + 精力）
          if (cw) {
            await runCardTiming(gs, cw, 'cookwareServed', seat, resolver, emit, { ...serveCtxExtra, isCooked: true, cookware: cw, dish });
          }
        } else if (rawIng) {
          await runCardTiming(gs, rawIng, 'onServed', seat, resolver, emit, { ...serveCtxExtra, isCooked: false, isSolo: true });
        }

        target.eaten = eaten + addSat;
        target.fedDelic = (target.fedDelic || 0) + totalDelic;
        const rem = remReqOf(target);

        if (rem > 0) {
          addEngineLog(gs, `${seat === 0 ? '' : `[敌方] `}投喂【${target.name}】${servedName} +${totalDelic}，余求 ${rem}。`, seat === 0 ? 'info' : 'enemy');
          emit({ type: 'served_partial', seat, target, totalDelic, rem, msg: `投喂 ${target.name} +${totalDelic}美味，还差 ${rem}。` });
          return { ok: true, poisoned: false, satisfied: false, totalDelic, rem, target, events };
        }

        // 满足顾客！
        const got = getEffectiveTraffic(gs, target, seat);
        if (zone === 'hall') gs.shared.hall = gs.shared.hall.filter(c => c.uid !== target.uid);
        else p.reservedCustomers = p.reservedCustomers.filter(c => c.uid !== target.uid);

        const ownedCopy = { ...target, traffic: got, rested: false, eaten: 0, fedDelic: 0 };
        p.ownedCustomers.push(ownedCopy);
        p.bonusTraffic += target.pendingTraffic || 0;
        let goldGain = (target.gold || 0) + (target.pendingGold || 0);
        if (target.pendingDoubleGold) goldGain *= 2;
        p.gold += goldGain;
        const pendingHallBuff = target.pendingHallBuff || 0;
        if (pendingHallBuff > 0) {
          gs.shared.hall.forEach(hc => { if (!hc.isVagabond) hc.traffic += pendingHallBuff; });
        }

        // 触发顾客的 onAcquired 时点
        await runCardTiming(gs, target, 'onAcquired', seat, resolver, emit, { customer: ownedCopy });

        addEngineLog(gs, `${seat === 0 ? '' : `[敌方] `}满足【${target.name}】，客流+${got}，资金+${goldGain}。`, seat === 0 ? 'info' : 'enemy');
        const winner = checkWinner(gs);
        emit({ type: 'served_satisfied', seat, target: ownedCopy, got, goldGain, totalDelic, winner, msg: `满足 ${target.name}！客流+${got} 💰+${goldGain}` });
        enqueueChainEvent(gs, { kind: 'SERVE_SATISFIED', seat, target: ownedCopy });
        await resolveChainQueue(gs, resolver, emit);
        return { ok: true, poisoned: false, satisfied: true, got, goldGain, totalDelic, target: ownedCopy, winner, events };
      }

      case 'REFRESH_HALL': {
        if (p.stamina < 1) return fail('精力不足！刷新大厅需要 1 精力。');
        if (!gs.shared.customerDeck.length) return fail('顾客牌堆已空！');
        p.stamina -= 1;
        gs.shared.hall.forEach(c => { c.eaten = 0; c.fedDelic = 0; gs.shared.customerDeck.unshift(c); });
        gs.shared.hall = [];
        gs.shared.customerDeck = shuffleArr(gs, gs.shared.customerDeck);
        refillHall(gs);
        addEngineLog(gs, `${seat === 0 ? '' : `[敌方] `}花费 1 精力刷新了大厅顾客。`, seat === 0 ? 'info' : 'enemy');
        emit({ type: 'hall_refreshed', seat, msg: '花费 1 精力重置了大厅顾客！' });
        return { ok: true, events };
      }

      case 'RESERVE_CUSTOMER': {
        if (p.reservedCustomers.length >= 3) return fail('预约席已满！');
        if (p.stamina < 1) return fail('精力不足！预约需 1 精力。');
        const t = gs.shared.hall.find(c => c.uid === action.targetUid);
        if (!t) return fail('大厅中未找到该顾客');
        p.stamina -= 1;
        gs.shared.hall = gs.shared.hall.filter(c => c.uid !== t.uid);
        p.reservedCustomers.push(t);
        addEngineLog(gs, `${seat === 0 ? '' : `[敌方] `}预约了【${t.name}】。`, seat === 0 ? 'info' : 'enemy');
        emit({ type: 'reserved', seat, target: t, msg: `已预约 ${t.name}` });
        return { ok: true, target: t, events };
      }

      case 'RESERVE_BLIND': {
        if (p.reservedCustomers.length >= 3) return fail('预约席已满！');
        if (p.stamina < 1) return fail('精力不足！盲约需 1 精力。');
        if (!gs.shared.customerDeck.length) return fail('顾客牌堆已空！');
        p.stamina -= 1;
        const c = gs.shared.customerDeck.pop();
        p.reservedCustomers.push(c);
        emit({ type: 'reserved', seat, target: c, blind: true, msg: `盲抽预约【${c.name}】` });
        return { ok: true, target: c, events };
      }

      case 'REST_CUSTOMER': {
        const c = p.ownedCustomers.find(x => x.uid === action.cusUid);
        if (!c || c.rested) return fail('该顾客当前无法休息');
        c.rested = true;
        if (action.useSkill) {
          await runCardTiming(gs, c, 'onRest', seat, resolver, emit, { customer: c });
          addEngineLog(gs, `${seat === 0 ? '' : `[敌方] `}休息【${c.name}】发动技能。`, seat === 0 ? 'info' : 'enemy');
          emit({ type: 'customer_rested', seat, customer: c, useSkill: true, msg: `【${c.name}】发动了休息技能` });
        } else {
          p.stamina += 1;
          addEngineLog(gs, `${seat === 0 ? '' : `[敌方] `}休息【${c.name}】，获得 1 精力。`, seat === 0 ? 'info' : 'enemy');
          emit({ type: 'customer_rested', seat, customer: c, useSkill: false, msg: `【${c.name}】休息：获得 1 精力` });
        }
        return { ok: true, customer: c, events };
      }

      case 'HERO_SKILL': {
        const sk = p.hero && p.hero.skill;
        if (!sk || p.skillCooldown > 0) return fail('专属技能冷却中');
        if (p.stamina < (sk.cost || 0)) return fail(`需要 ${sk.cost || 0} 精力`);
        p.stamina -= (sk.cost || 0);
        p.skillCooldown = sk.cooldown || 2;
        if (typeof sk.apply === 'function') {
          const ctx = makeEffectContext(gs, seat, resolver, emit, { skill: sk });
          await sk.apply(ctx);
        }
        addEngineLog(gs, `${seat === 0 ? '' : `[敌方] `}发动专属技能【${sk.name}】！`, seat === 0 ? 'info' : 'enemy');
        emit({ type: 'hero_skill', seat, skill: sk, msg: `发动了【${sk.name}】！` });
        return { ok: true, skill: sk, events };
      }

      case 'ENTER_HUNT': {
        if (!gs.shared.huntingUnlocked) return fail('狩猎尚未解锁');
        const lv = action.level || 1;
        const { MONSTER_POOLS } = getPools();
        const pool = MONSTER_POOLS[lv] || [];
        p.inHunting = true;
        p.huntLevel = lv;
        p.huntChoices = shuffleArr(gs, pool).slice(0, 3).map(m => ({ ...cloneCardInstance(m, nextUid(gs, 'mon')), dmg: 0 }));
        p.activeHuntMonster = null;
        emit({ type: 'hunt_enter', seat, level: lv, choices: p.huntChoices });
        return { ok: true, choices: p.huntChoices, events };
      }

      case 'START_HUNT': {
        const m = p.huntChoices.find(x => x.uid === action.monUid);
        if (!m) return fail('未找到目标野生动物');
        p.activeHuntMonster = m;
        emit({ type: 'hunt_start', seat, monster: m });
        return { ok: true, monster: m, events };
      }

      case 'STRIKE_HUNT': {
        const m = p.activeHuntMonster;
        if (!m) return fail('当前无狩猎目标');
        if (p.stamina < m.atk) return fail(`精力不足！攻击需要 ${m.atk} 精力`);
        p.stamina -= m.atk;
        const res = damageMonster(gs, seat, 1, emit);
        return { ok: true, ...res, events };
      }

      case 'EXIT_HUNT': {
        p.inHunting = false;
        p.activeHuntMonster = null;
        p.huntChoices = [];
        emit({ type: 'hunt_exit', seat, msg: '退出狩猎，清空伤害并结束回合' });
        return { ok: true, forceEndTurn: true, events };
      }

      case 'END_TURN': {
        p.hallHalved = false;
        resetPartialFeeding(gs);
        const nextSeat = oppOf(seat);
        const np = getSeat(gs, nextSeat);
        // 触发当前方回合结束钩子（如拥有的顾客有 onTurnEnd）
        for (const c of p.ownedCustomers) await runCardTiming(gs, c, 'onTurnEnd', seat, resolver, emit);
        gs.shared.activeSeat = nextSeat;
        if (nextSeat === 0) gs.shared.turn += 1;
        // 下一座位准备阶段（全局第 1 回合双方都不抽牌，与旧规则一致）
        const drawn = gs.shared.turn > 1 ? drawCards(gs, nextSeat, 2) : 0;
        np.stamina = 0;
        if (np.skillCooldown > 0) np.skillCooldown--;
        np.ownedCustomers.forEach(c => { c.rested = false; });
        np.cookware.forEach(cw => {
          if (cw.frozen > 0) cw.frozen--;
          if (!cw.dish && cw.staged.length === 0 && cw.frozen === 0) cw.rested = false;
        });
        refillHall(gs);
        for (const c of np.ownedCustomers) await runCardTiming(gs, c, 'onTurnStart', nextSeat, resolver, emit);
        emit({ type: 'turn_started', seat: nextSeat, drawn, turn: gs.shared.turn });
        return { ok: true, nextSeat, drawn, turn: gs.shared.turn, events };
      }

      default:
        return fail(`未知动作类型：${action.type}`, 'UNKNOWN_ACTION');
    }
  }

  // ==================== FUTURE PVP ANTI-CHEAT VIEW ====================
  function sanitizeStateForSeat(gs, viewerSeat) {
    const opp = oppOf(viewerSeat);
    return {
      shared: {
        stage: gs.shared.stage,
        winGoal: gs.shared.winGoal,
        turn: gs.shared.turn,
        activeSeat: gs.shared.activeSeat,
        gameOver: gs.shared.gameOver,
        winnerSeat: gs.shared.winnerSeat,
        huntingUnlocked: gs.shared.huntingUnlocked,
        hall: gs.shared.hall,
        customerDeckCount: gs.shared.customerDeck.length
      },
      self: gs.players[viewerSeat],
      opponent: {
        ...gs.players[opp],
        hand: gs.players[opp].hand.map(() => ({ hidden: true })),
        deck: gs.players[opp].deck.map(() => ({ hidden: true }))
      }
    };
  }

  ChefGame.Engine = {
    TIMINGS: [
      'onPlay', 'onStage', 'onCalcCook', 'onCooked',
      'onCalcRawServe', 'onServed', 'onAcquired', 'onRest',
      'onAura', 'onTurnStart', 'onTurnEnd',
      'cookwareSkill', 'cookwareServed'
    ],
    createGameState,
    initGameState,
    dispatch,
    drawCards,
    refillHall,
    recalcTraffic,
    checkWinner,
    resetPartialFeeding,
    damageMonster,
    getEffectiveTraffic,
    remReqOf,
    isInHall,
    evaluateCookGroup,
    getMatchingRecipes,
    getActivatableRecipeOptions,
    applyRecipeCardToDish,
    buildIngredientDeck,
    buildRecipeDeck,
    buildCustomerDeck,
    createCookware,
    cloneCardInstance,
    findTemplate,
    shuffleArr,
    nextRng,
    nextUid,
    sanitizeStateForSeat,
    oppOf
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ChefGame.Engine;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
