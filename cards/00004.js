/**
 * 卡牌代号：00004
 * 卡牌名称：🍄 荧光茸
 * 分类：食材
 * 数值：美味 1+1 | 费用/条件：0精力
 * 效果：直接作为食材上菜时，美味值有50%概率变成**毒**（弃掉被上菜的顾客）。
 */
window.ChefGame.registerCard({
  "id": "glow_shroom",
  "name": "荧光茸",
  "icon": "🍄",
  "kind": "ingredient",
  "cost": 0,
  "costType": "stamina",
  "flavor": "鲜",
  "tags": [
    "真菌"
  ],
  "baseVal": 1,
  "cookBonus": 1,
  "copyCount": 3,
  "rawPoisonChance": 0.5,
  "effect": "直接作为食材上菜时，美味值有50%概率变成**毒**（弃掉被上菜的顾客）。",
  "flavorText": "洞窟中散发幽蓝微光的菌子，火候不够会让人产生幻觉。",
  "code": "00004",
  "category": "ingredient"
,
  effects: [
    {
      timing: 'onCalcRawServe',
      optional: false,
      apply: (ctx) => { if (ctx.rng() < 0.5) ctx.setPoison('荧光茸'); }
    }
  ]
});
