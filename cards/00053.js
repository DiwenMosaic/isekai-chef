/**
 * 卡牌代号：00053
 * 卡牌名称：🔱 猎户铁叉
 * 分类：厨具卡（狩猎特化）
 * 数值：烹饪费用 1 精力 | 容量 1 | 烹饪加成 +0
 * 效果：休息：对当前狩猎中的野生动物造成 2 点伤害；若没有猎物则改为获得 1 精力。
 */
window.ChefGame.registerCard({
  code: '00053',
  id: 'hunter_fork',
  name: '猎户铁叉',
  icon: '🔱',
  category: 'cookware',
  kind: 'cookware',
  cost: 1,
  cap: 1,
  cookBonus: 0,
  skillCost: 0,
  skillDesc: '休息：对当前猎物造成 2 点伤害（无猎物则获得 1 精力）',
  effect: '休息：对当前狩猎中的野生动物造成 2 点伤害；若没有猎物则改为获得 1 精力。',
  tags: ['狩猎特化'],
  starter: false,
  price: 90,
  effects: [
    {
      timing: 'cookwareSkill',
      optional: false,
      apply: (ctx) => {
        if (!ctx.dealHuntDamage(ctx.seat, 2)) ctx.gainStamina(ctx.seat, 1);
      }
    }
  ]
});
