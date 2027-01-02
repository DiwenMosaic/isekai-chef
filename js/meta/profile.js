/**
 * 玩家档案：金币、卡牌收藏与卡组构筑（localStorage 持久化）。
 *
 * 构筑规则（与引擎 loadout 对应）：
 *   - 厨具：最多装备 3 件，同名厨具只能拥有 1 件
 *   - 主卡组（食材 + 能力卡）：最多 10 张，同名最多 3 张
 *   - 菜谱卡组（菜肴卡）：最多 10 张，同名最多 2 张
 *
 * 注：这是客户端养成数据，不属于权威对战状态；未来联机时服务器仍只需接收
 * 已验证的 loadout（mainDeck / recipeDeck / cookware 代号列表）。
 */
const Profile = window.ChefGame.Profile = (function () {
  const STORAGE_KEY = 'isekai_chef_profile_v1';
  const MAIN_LIMIT = 10;
  const RECIPE_LIMIT = 10;
  const COOKWARE_LIMIT = 3;
  const MAIN_NAME_LIMIT = 3;
  const RECIPE_NAME_LIMIT = 2;
  const SHOP_CATEGORIES = ['cookware', 'ingredient', 'ability', 'recipe'];

  const STARTER_MAIN_DECK = [
    '00001', '00001', // 月光葱 ×2
    '00003', '00003', // 蜜露番茄 ×2
    '00007', '00007', // 平原咕咕鸡 ×2
    '00002',          // 火晶姜
    '00006',          // 霜糖苹果
    '00009',          // 黄金角牛
    '00013'           // 冥想沉淀
  ];
  const STARTER_RECIPE_DECK = ['00047', '00047']; // 月光葱爆肉 ×2（第 1 关教学也需要）
  const STARTER_COOKWARE = ['00050', '00051', '00052']; // 黑铁炒锅 / 秘银砂锅 / 矮人烤架
  const STARTER_OWNED = {
    '00050': 1, '00051': 1, '00052': 1,
    '00001': 3, '00002': 2, '00003': 3, '00006': 2, '00007': 3, '00009': 1, '00013': 1,
    '00047': 2
  };
  const ENEMY_RECIPE_DECK = ['00046', '00046', '00047', '00047', '00048', '00048', '00049', '00049'];
  const ENEMY_MAIN_DECKS = {
    1: STARTER_MAIN_DECK.slice(),
    2: STARTER_MAIN_DECK.slice(),
    3: ['00001', '00001', '00003', '00003', '00005', '00006', '00007', '00007', '00009', '00013'],
    4: ['00003', '00003', '00005', '00005', '00006', '00006', '00007', '00007', '00010', '00016'],
    5: ['00003', '00003', '00005', '00005', '00007', '00007', '00009', '00009', '00010', '00010']
  };
  const ENEMY_COOKWARE = {
    1: ['00050', '00051', '00052'],
    2: ['00050', '00051', '00052'],
    3: ['00050', '00051', '00052'],
    4: ['00050', '00051', '00054'],
    5: ['00050', '00052', '00054']
  };

  function getCard(code) {
    return window.ChefGame.cardMap[code] || null;
  }

  function maxOwned(card) {
    if (!card) return 0;
    if (card.category === 'cookware') return 1;
    if (card.category === 'recipe') return 2;
    if (card.category === 'ingredient' || card.category === 'ability') return 3;
    return 0;
  }

  function defaultProfile() {
    return {
      version: 1,
      gold: 50,
      owned: { ...STARTER_OWNED },
      mainDeck: STARTER_MAIN_DECK.slice(),
      recipeDeck: STARTER_RECIPE_DECK.slice(),
      cookware: STARTER_COOKWARE.slice()
    };
  }

  function deckNameCount(arr, name) {
    return (arr || []).filter(code => (getCard(code) || {}).name === name).length;
  }

  function sanitizeDeck(raw, allowedCategories, limit, nameLimit) {
    const out = [];
    const perCode = {};
    const perName = {};
    (Array.isArray(raw) ? raw : []).forEach(code => {
      const c = getCard(code);
      if (!c || !allowedCategories.includes(c.category)) return;
      if (out.length >= limit) return;
      if ((perCode[code] || 0) >= (data.owned[code] || 0)) return;
      if ((perName[c.name] || 0) >= nameLimit) return;
      out.push(code);
      perCode[code] = (perCode[code] || 0) + 1;
      perName[c.name] = (perName[c.name] || 0) + 1;
    });
    return out;
  }

  function sanitize(raw) {
    if (!raw || typeof raw !== 'object') return defaultProfile();
    const def = defaultProfile();
    const out = {
      version: 1,
      gold: Math.max(0, Math.floor(Number(raw.gold) || 0)),
      owned: {},
      mainDeck: [],
      recipeDeck: [],
      cookware: []
    };

    // 收藏：合并初始赠送卡，并限制每张卡的拥有上限
    Object.keys(window.ChefGame.cardMap || {}).forEach(code => {
      const c = getCard(code);
      const max = maxOwned(c);
      if (max <= 0) return;
      let count = raw.owned && raw.owned[code] !== undefined ? raw.owned[code] : (def.owned[code] || 0);
      count = Math.max(0, Math.min(max, Math.floor(Number(count) || 0)));
      if (count > 0) out.owned[code] = count;
    });

    data = out; // sanitizeDeck 需要读取已清洗的 owned
    out.mainDeck = sanitizeDeck(
      Array.isArray(raw.mainDeck) ? raw.mainDeck : def.mainDeck,
      ['ingredient', 'ability'], MAIN_LIMIT, MAIN_NAME_LIMIT
    );
    if (!out.mainDeck.length) {
      out.mainDeck = sanitizeDeck(def.mainDeck, ['ingredient', 'ability'], MAIN_LIMIT, MAIN_NAME_LIMIT);
    }
    out.recipeDeck = sanitizeDeck(
      Array.isArray(raw.recipeDeck) ? raw.recipeDeck : def.recipeDeck,
      ['recipe'], RECIPE_LIMIT, RECIPE_NAME_LIMIT
    );
    const rawCw = Array.isArray(raw.cookware) ? raw.cookware : def.cookware;
    rawCw.forEach(code => {
      if (out.cookware.length >= COOKWARE_LIMIT) return;
      const c = getCard(code);
      if (!c || c.category !== 'cookware') return;
      if ((out.owned[code] || 0) < 1) return;
      if (out.cookware.includes(code)) return;
      out.cookware.push(code);
    });
    return out;
  }

  let data = null;
  const api = {
    get data() { return data; },
    MAIN_LIMIT, RECIPE_LIMIT, COOKWARE_LIMIT, MAIN_NAME_LIMIT, RECIPE_NAME_LIMIT,
    STARTER_MAIN_DECK, STARTER_RECIPE_DECK, STARTER_COOKWARE,

    getCard,
    maxOwned,
    price(card) {
      if (!card) return 0;
      if (Number.isFinite(card.price)) return card.price;
      let p = 0;
      if (card.category === 'ingredient') {
        p = 20 + ((card.baseVal || 0) + (card.cookBonus || 0)) * 8 + (card.cost || 0) * 6;
        p += (card.drawOnServe || 0) * 12 + (card.staminaOnServe || 0) * 10 + (card.trafficBonusOnServe || 0) * 15;
        if ((card.effects || []).length) p += 8;
      } else if (card.category === 'ability') {
        p = 30 + (card.cost || 0) * 15 + ((card.effects || []).length ? 10 : 0);
      } else if (card.category === 'recipe') {
        p = 50 + (card.bonusDelic || 0) * 15 + (card.effects || []).length * 15;
      } else if (card.category === 'cookware') {
        p = 40 + (card.cost || 0) * 15 + (card.cap || 0) * 10 + (card.cookBonus || 0) * 15 + ((card.effects || []).length ? 30 : 0);
      }
      return Math.max(5, Math.round(p / 5) * 5);
    },
    isShopCategory(category) { return SHOP_CATEGORIES.includes(category); },
    shopCards(category) {
      return (window.ChefGame.cardList || [])
        .filter(c => c.category === category)
        .slice()
        .sort((a, b) => api.price(a) - api.price(b) || a.code.localeCompare(b.code));
    },
    ownedCount(code) { return (data.owned[code] || 0); },
    countInMain(code) { return data.mainDeck.filter(c => c === code).length; },
    countInRecipe(code) { return data.recipeDeck.filter(c => c === code).length; },
    nameCountInMain(name) { return deckNameCount(data.mainDeck, name); },
    nameCountInRecipe(name) { return deckNameCount(data.recipeDeck, name); },

    buy(code) {
      const c = getCard(code);
      if (!c || !api.isShopCategory(c.category)) return { ok: false, msg: '该卡牌不可购买' };
      const owned = data.owned[code] || 0;
      if (owned >= maxOwned(c)) return { ok: false, msg: '已达到拥有上限' };
      const cost = api.price(c);
      if (data.gold < cost) return { ok: false, msg: `金币不足（需要 ${cost}）` };
      data.gold -= cost;
      data.owned[code] = owned + 1;
      save();
      return { ok: true, msg: `购入【${c.name}】`, cost };
    },

    canAddMain(code) {
      const c = getCard(code);
      if (!c || (c.category !== 'ingredient' && c.category !== 'ability')) return { ok: false, msg: '该卡不能加入主卡组' };
      if (api.countInMain(code) >= (data.owned[code] || 0)) return { ok: false, msg: '已没有多余的该卡' };
      if (data.mainDeck.length >= MAIN_LIMIT) return { ok: false, msg: '主卡组已满（10 张）' };
      if (api.nameCountInMain(c.name) >= MAIN_NAME_LIMIT) return { ok: false, msg: '同名卡最多 3 张' };
      return { ok: true };
    },
    addMain(code) {
      const chk = api.canAddMain(code);
      if (!chk.ok) return chk;
      data.mainDeck.push(code);
      save();
      return { ok: true, msg: `已将【${getCard(code).name}】加入主卡组` };
    },
    removeMain(code) {
      const idx = data.mainDeck.indexOf(code);
      if (idx < 0) return { ok: false, msg: '卡组中没有该卡' };
      if (data.mainDeck.length <= 1) return { ok: false, msg: '主卡组至少保留 1 张卡' };
      data.mainDeck.splice(idx, 1);
      save();
      return { ok: true, msg: `已将【${getCard(code).name}】移出主卡组` };
    },

    canAddRecipe(code) {
      const c = getCard(code);
      if (!c || c.category !== 'recipe') return { ok: false, msg: '该卡不能加入菜谱卡组' };
      if (api.countInRecipe(code) >= (data.owned[code] || 0)) return { ok: false, msg: '已没有多余的该卡' };
      if (data.recipeDeck.length >= RECIPE_LIMIT) return { ok: false, msg: '菜谱卡组已满（10 张）' };
      if (api.nameCountInRecipe(c.name) >= RECIPE_NAME_LIMIT) return { ok: false, msg: '同名菜肴卡最多 2 张' };
      return { ok: true };
    },
    addRecipe(code) {
      const chk = api.canAddRecipe(code);
      if (!chk.ok) return chk;
      data.recipeDeck.push(code);
      save();
      return { ok: true, msg: `已将【${getCard(code).name}】加入菜谱卡组` };
    },
    removeRecipe(code) {
      const idx = data.recipeDeck.indexOf(code);
      if (idx < 0) return { ok: false, msg: '菜谱卡组中没有该卡' };
      data.recipeDeck.splice(idx, 1);
      save();
      return { ok: true, msg: `已将【${getCard(code).name}】移出菜谱卡组` };
    },

    canEquipCookware(code) {
      const c = getCard(code);
      if (!c || c.category !== 'cookware') return { ok: false, msg: '该卡不是厨具' };
      if ((data.owned[code] || 0) < 1) return { ok: false, msg: '尚未拥有该厨具' };
      if (data.cookware.includes(code)) return { ok: false, msg: '已经装备' };
      if (data.cookware.length >= COOKWARE_LIMIT) return { ok: false, msg: '厨具已满（3 件）' };
      return { ok: true };
    },
    equipCookware(code) {
      const chk = api.canEquipCookware(code);
      if (!chk.ok) return chk;
      data.cookware.push(code);
      save();
      return { ok: true, msg: `已装备【${getCard(code).name}】` };
    },
    unequipCookware(code) {
      const idx = data.cookware.indexOf(code);
      if (idx < 0) return { ok: false, msg: '没有装备该厨具' };
      data.cookware.splice(idx, 1);
      save();
      return { ok: true, msg: `已卸下【${getCard(code).name}】` };
    },

    syncGoldFromGame(gold) {
      const n = Math.max(0, Math.floor(Number(gold) || 0));
      if (n !== data.gold) { data.gold = n; save(); }
    },
    reset() {
      data = defaultProfile();
      save();
    },

    getPlayerLoadoutForStage(stage) {
      // 第 1 关教学固定演示基础三厨具与月光葱爆肉菜谱，避免玩家调整构筑后卡死教学
      if (Number(stage) === 1) {
        return {
          mainDeck: data.mainDeck.slice(),
          recipeDeck: ['00047', '00047'],
          cookware: STARTER_COOKWARE.slice()
        };
      }
      return {
        mainDeck: data.mainDeck.slice(),
        recipeDeck: data.recipeDeck.slice(),
        cookware: data.cookware.slice()
      };
    },
    getEnemyLoadoutForStage(stage) {
      const s = Math.min(5, Math.max(1, Number(stage) || 1));
      return {
        mainDeck: (ENEMY_MAIN_DECKS[s] || STARTER_MAIN_DECK).slice(),
        recipeDeck: ENEMY_RECIPE_DECK.slice(),
        cookware: (ENEMY_COOKWARE[s] || STARTER_COOKWARE).slice()
      };
    }
  };

  function save() {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) { /* file:// 或隐私模式下可能不可用，内存档案仍可工作 */ }
  }
  function load() {
    let raw = null;
    try {
      if (typeof localStorage !== 'undefined') raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    } catch (e) { raw = null; }
    return sanitize(raw);
  }

  data = load();
  save();
  return api;
})();
