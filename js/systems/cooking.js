/**
 * 烹饪评分与食谱联动判定
 */
function evaluateCookGroup(ingredients, cw) {
  let baseSum = 0, bonusSum = 0, fruitCount = 0;
  let hasPlant = false, hasAnimal = false, hasAllium = false, hasPheasant = false, hasFungus = false, hasDragon = false, hasSpicy = false, hasSquid = false;
  let drawOnServe = 0, staminaOnServe = 0, trafficBonus = 0, goldBonus = 0, doubleGold = false, purgeHall = false;
  const recipeNames = [];

  ingredients.forEach(ing => {
    baseSum += ing.baseVal || 0;
    bonusSum += ing.cookBonus || 0;
    if (ing.tags.includes('植物')) hasPlant = true;
    if (ing.tags.includes('动物') || ing.tags.includes('圣兽')) hasAnimal = true;
    if (ing.tags.includes('石蒜科') || ing.tags.includes('姜科')) hasAllium = true;
    if (ing.tags.includes('雉科')) hasPheasant = true;
    if (ing.tags.includes('真菌')) hasFungus = true;
    if (ing.tags.includes('龙族')) hasDragon = true;
    if (ing.flavor === '辣') hasSpicy = true;
    if (ing.tags.includes('水果')) fruitCount++;
    if (ing.id === 'deep_squid') hasSquid = true;
    if (ing.drawOnServe) drawOnServe += ing.drawOnServe;
    if (ing.staminaOnServe) staminaOnServe += ing.staminaOnServe;
    if (ing.trafficBonusOnServe) trafficBonus += ing.trafficBonusOnServe;
    if (ing.goldBonusOnServe) goldBonus += ing.goldBonusOnServe;
    if (ing.doubleGoldOnServe) doubleGold = true;
    if (ing.purgeHall) purgeHall = true;
    if (ing.drawOnSoloServe && ingredients.length === 1) drawOnServe += ing.drawOnSoloServe;
  });

  const isPoison = ingredients.length === 1 && ingredients[0].id === 'rock_boar';
  let synergyBonus = 0, hallTrafficBuff = 0;
  const triggers = [];
  if (hasPheasant && hasFungus) { synergyBonus += 1; hallTrafficBuff += 5; recipeNames.push('菌菇鸡汤'); triggers.push('【菌菇鸡汤】美味+1，上菜后大厅客流量+5'); }
  if ((hasDragon || hasAnimal) && hasSpicy) { synergyBonus += 4; trafficBonus += 3; recipeNames.push('龙炎烤肉'); triggers.push('【龙炎烤肉】美味+4，上菜后客流量+3'); }
  else if (hasAnimal && hasAllium) { synergyBonus += 2; recipeNames.push('月光葱爆肉'); triggers.push('【月光葱爆肉】美味+2'); }
  if (hasSquid && (hasAllium || hasSpicy)) { synergyBonus += 3; triggers.push('【深海魔鱿】美味+3'); }
  if (fruitCount >= 2) { synergyBonus += 2; drawOnServe += 1; staminaOnServe += 1; recipeNames.push('圣果拼盘'); triggers.push('【圣果拼盘】美味+2，上菜抽1并+1精力'); }
  let searchAnimalOnServe = false;
  if (ingredients.some(i => i.id === 'rock_boar')) {
    if (hasPlant) { synergyBonus += 2; triggers.push('【岩甲野猪】与植物烹饪：美味+2'); }
    if (ingredients.filter(i => i.tags.includes('动物')).length >= 2) {
      synergyBonus += 2;
      searchAnimalOnServe = true;
      triggers.push('【岩甲野猪】与动物烹饪：美味+2，上菜后检索1张动物食材');
    }
  }
  if (cw && cw.id === 'claypot') triggers.push('【秘银砂锅】上菜后抽1张牌');

  const cookwareBonus = cw ? cw.cookBonus : 0;
  return {
    name: recipeNames.length ? `《${recipeNames[0]}》` : '《美味佳肴》',
    total: baseSum + bonusSum + cookwareBonus + synergyBonus,
    isPoison,
    drawOnServe: drawOnServe + (cw && cw.id === 'claypot' ? 1 : 0),
    staminaOnServe, trafficBonus, goldBonus, doubleGold, hallTrafficBuff, purgeHall,
    ingredients: ingredients.slice(),
    searchAnimalOnServe,
    triggers
  };
}

