/**
 * 采购 / 准备页面：用关卡中获得的金币购买更强的厨具、食材、能力卡与菜肴卡，
 * 并在同一页调整厨具（≤3）、主卡组（≤10，同名≤3）、菜谱卡组（≤10，同名≤2）。
 */
let shopCtx = { nextStage: null };
let shopTab = 'cookware';
const SHOP_TABS = [
  { id: 'cookware', label: '🍳 厨具' },
  { id: 'ingredient', label: '🥬 食材' },
  { id: 'ability', label: '✨ 能力' },
  { id: 'recipe', label: '📖 菜肴' }
];

function shopCategoryLabel(c) {
  if (!c) return '';
  if (c.category === 'cookware') return '厨具';
  if (c.category === 'ingredient') return '食材';
  if (c.category === 'ability') return '能力卡';
  if (c.category === 'recipe') return '菜肴卡';
  return '';
}

function shopCostText(c) {
  if (c.category === 'ingredient') return c.costType === 'discard' ? '弃 1 手牌' : `⚡${c.cost || 0}`;
  if (c.category === 'ability') return `⚡${c.cost || 0}`;
  return '';
}

function shopStatsText(c) {
  if (c.category === 'cookware') {
    return `烹饪 ⚡${c.cost || 0} · 容量 ${c.cap || 1} · 美味 +${c.cookBonus || 0}`;
  }
  if (c.category === 'ingredient') {
    return `美味 ${c.baseVal || 0}+${c.cookBonus || 0} · ${shopCostText(c)}`;
  }
  if (c.category === 'ability') {
    return `消耗 ${c.cost || 0} 精力`;
  }
  if (c.category === 'recipe') {
    return `材料：${c.req || '—'} · 额外美味 +${c.bonusDelic || 0}`;
  }
  return '';
}

function shopEffectText(c) {
  const raw = c.category === 'recipe' ? (c.bonus || c.effect || '') : (c.effect || c.skillDesc || '');
  return fmtText(raw || '无。');
}

function shopCardHtml(c) {
  const code = c.code;
  const owned = Profile.ownedCount(code);
  const max = Profile.maxOwned(c);
  const price = Profile.price(c);
  const equipped = c.category === 'cookware' && Profile.data.cookware.includes(code);
  const buttons = [];
  const canAfford = Profile.data.gold >= price;

  if (owned < max && c.category !== 'cookware') {
    buttons.push(`<button class="shop-btn btn-gold" data-shop-action="buy" data-shop-code="${code}" ${canAfford ? '' : 'disabled'} title="${canAfford ? '' : '金币不足'}">购买 💰${price}</button>`);
  } else if (c.category === 'cookware') {
    if (owned < 1) {
      buttons.push(`<button class="shop-btn btn-gold" data-shop-action="buy" data-shop-code="${code}" ${canAfford ? '' : 'disabled'} title="${canAfford ? '' : '金币不足'}">购买 💰${price}</button>`);
    } else if (equipped) {
      buttons.push(`<button class="shop-btn btn-slate" data-shop-action="unequip" data-shop-code="${code}">卸下</button>`);
    } else {
      const chk = Profile.canEquipCookware(code);
      buttons.push(`<button class="shop-btn btn-emerald" data-shop-action="equip" data-shop-code="${code}" ${chk.ok ? '' : 'disabled'} title="${chk.ok ? '' : chk.msg}">装备</button>`);
    }
  }

  if (c.category === 'ingredient' || c.category === 'ability') {
    const inDeck = Profile.countInMain(code);
    if (owned > 0 && inDeck < owned) {
      const chk = Profile.canAddMain(code);
      buttons.push(`<button class="shop-btn btn-slate" data-shop-action="add-main" data-shop-code="${code}" ${chk.ok ? '' : 'disabled'} title="${chk.ok ? '' : chk.msg}">+ 入主卡组</button>`);
    } else if (owned > 0) {
      buttons.push('<span class="shop-tag">已全部入组</span>');
    }
  }
  if (c.category === 'recipe') {
    const inDeck = Profile.countInRecipe(code);
    if (owned > 0 && inDeck < owned) {
      const chk = Profile.canAddRecipe(code);
      buttons.push(`<button class="shop-btn btn-slate" data-shop-action="add-recipe" data-shop-code="${code}" ${chk.ok ? '' : 'disabled'} title="${chk.ok ? '' : chk.msg}">+ 入菜谱卡组</button>`);
    } else if (owned > 0) {
      buttons.push('<span class="shop-tag">已全部入组</span>');
    }
  }

  const deckInfo = (c.category === 'ingredient' || c.category === 'ability')
    ? `主卡组中 ${Profile.countInMain(code)}`
    : c.category === 'recipe' ? `菜谱卡组中 ${Profile.countInRecipe(code)}` : '';

  return `
    <div class="shop-card ${equipped ? 'is-equipped' : ''}">
      <div class="flex items-start justify-between gap-1.5">
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="text-2xl leading-none shrink-0">${c.icon}</span>
          <div class="min-w-0">
            <div class="text-xs font-black text-amber-100 truncate">${c.name}</div>
            <div class="text-[10px] text-amber-200/80">${shopCategoryLabel(c)} · 拥有 ${owned}/${max}${equipped ? ' · 已装备' : ''}${deckInfo ? ' · ' + deckInfo : ''}</div>
          </div>
        </div>
        <span class="shop-price">💰${price}</span>
      </div>
      <div class="text-[10px] text-amber-100/75 mt-1 leading-snug">${shopStatsText(c)}</div>
      <div class="text-[10px] text-slate-100/85 mt-0.5 leading-snug">${shopEffectText(c)}</div>
      <div class="flex flex-wrap items-center gap-1 mt-1.5">${buttons.join('')}</div>
    </div>
  `;
}

function shopDeckGroupHtml(title, codes, removeAction, limit, nameLimit) {
  const rows = [];
  const seen = new Set();
  codes.forEach(code => {
    if (seen.has(code)) return;
    seen.add(code);
    const c = Profile.getCard(code);
    if (!c) return;
    const count = codes.filter(x => x === code).length;
    rows.push(`
      <div class="shop-deck-row">
        <span class="min-w-0 flex items-center gap-1 truncate">${c.icon} <span class="truncate">${c.name}</span><b class="text-amber-300">×${count}</b></span>
        <button class="shop-remove" data-shop-action="${removeAction}" data-shop-code="${code}" title="移出">−</button>
      </div>
    `);
  });
  return `
    <div class="shop-deck-section">
      <div class="shop-deck-title"><span>${title}</span><span class="text-amber-300">${codes.length}/${limit}</span></div>
      ${rows.length ? rows.join('') : '<div class="shop-deck-empty">尚未携带</div>'}
      <div class="shop-deck-rule">同名最多 ${nameLimit} 张</div>
    </div>
  `;
}

function renderShop() {
  document.getElementById('shop-gold').textContent = Profile.data.gold;
  document.getElementById('shop-subtitle').textContent = shopCtx.nextStage
    ? `通关金币已结算 · 准备第 ${shopCtx.nextStage} 关`
    : '采购更强的卡牌，并调整你的厨具 / 主卡组 / 菜谱卡组';

  const tabsEl = document.getElementById('shop-tabs');
  tabsEl.innerHTML = SHOP_TABS.map(t =>
    `<button class="hs-tab ${shopTab === t.id ? 'active' : ''}" data-shop-tab="${t.id}">${t.label}</button>`
  ).join('');

  const cards = Profile.shopCards(shopTab);
  document.getElementById('shop-list').innerHTML = `
    <div class="shop-grid">${cards.map(shopCardHtml).join('')}</div>
  `;

  const d = Profile.data;
  const cwRows = d.cookware.map(code => {
    const c = Profile.getCard(code);
    if (!c) return '';
    return `<div class="shop-deck-row"><span class="min-w-0 flex items-center gap-1 truncate">${c.icon} <span class="truncate">${c.name}</span></span><button class="shop-remove" data-shop-action="unequip" data-shop-code="${code}" title="卸下">−</button></div>`;
  }).join('');
  document.getElementById('shop-deck').innerHTML = `
    <div class="shop-deck-section">
      <div class="shop-deck-title"><span>🍳 厨具</span><span class="text-amber-300">${d.cookware.length}/${Profile.COOKWARE_LIMIT}</span></div>
      ${cwRows || '<div class="shop-deck-empty">尚未装备厨具</div>'}
      <div class="shop-deck-rule">最多装备 3 件厨具</div>
    </div>
    ${shopDeckGroupHtml('🃏 主卡组', d.mainDeck, 'remove-main', Profile.MAIN_LIMIT, Profile.MAIN_NAME_LIMIT)}
    ${shopDeckGroupHtml('📖 菜谱卡组', d.recipeDeck, 'remove-recipe', Profile.RECIPE_LIMIT, Profile.RECIPE_NAME_LIMIT)}
  `;
  document.getElementById('shop-hint').textContent = '厨具上限 3 · 主卡组 10 张（同名≤3） · 菜谱卡组 10 张（同名≤2） · 金币会保存';
  const nextBtn = document.getElementById('shop-next');
  if (shopCtx.nextStage) {
    nextBtn.classList.remove('hidden');
    nextBtn.textContent = `开始第 ${shopCtx.nextStage} 关 →`;
  } else {
    nextBtn.classList.add('hidden');
  }
}

function openShopScreen(opts = {}) {
  shopCtx = { nextStage: opts.nextStage || null };
  if (window.hideCardPreview) window.hideCardPreview();
  if (window.clearTargeting) window.clearTargeting();
  document.getElementById('home-screen').classList.add('hidden');
  document.getElementById('game-screen').classList.add('hidden');
  document.getElementById('shop-screen').classList.remove('hidden');
  state.screen = 'shop';
  renderShop();
}

function closeShopScreen() {
  document.getElementById('shop-screen').classList.add('hidden');
  document.getElementById('home-screen').classList.remove('hidden');
  state.screen = 'home';
}

function shopHandleAction(action, code) {
  if (!action || !code) return;
  let res = null;
  if (action === 'buy') res = Profile.buy(code);
  else if (action === 'equip') res = Profile.equipCookware(code);
  else if (action === 'unequip') res = Profile.unequipCookware(code);
  else if (action === 'add-main') res = Profile.addMain(code);
  else if (action === 'add-recipe') res = Profile.addRecipe(code);
  else if (action === 'remove-main') res = Profile.removeMain(code);
  else if (action === 'remove-recipe') res = Profile.removeRecipe(code);
  if (!res) return;
  if (res.ok) {
    if (typeof showToast === 'function') showToast(`🛒 ${res.msg}`, 'amber');
  } else {
    if (typeof showToast === 'function') showToast(res.msg, 'rose');
  }
  renderShop();
}

document.getElementById('shop-tabs').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-shop-tab]');
  if (!btn) return;
  if (typeof SFX !== 'undefined') SFX.click();
  shopTab = btn.dataset.shopTab;
  renderShop();
});
document.getElementById('shop-list').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-shop-action]');
  if (!btn) return;
  shopHandleAction(btn.dataset.shopAction, btn.dataset.shopCode);
});
document.getElementById('shop-deck').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-shop-action]');
  if (!btn) return;
  shopHandleAction(btn.dataset.shopAction, btn.dataset.shopCode);
});
document.getElementById('shop-close').addEventListener('click', () => { if (typeof SFX !== 'undefined') SFX.click(); closeShopScreen(); });
document.getElementById('shop-home').addEventListener('click', () => { if (typeof SFX !== 'undefined') SFX.click(); closeShopScreen(); });
document.getElementById('shop-next').addEventListener('click', () => {
  if (typeof SFX !== 'undefined') SFX.click();
  if (shopCtx.nextStage) {
    const n = shopCtx.nextStage;
    closeShopScreen();
    startStage(n, true);
  } else {
    closeShopScreen();
  }
});
