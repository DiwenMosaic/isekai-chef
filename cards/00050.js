/**
 * 卡牌代号：00050
 * 卡牌名称：🍳 黑铁炒锅
 * 分类：厨具卡（初始厨具）
 * 数值：烹饪费用 2 精力 | 容量 3 | 烹饪加成 +1
 * 效果：休息：拉一个新的顾客进大厅。
 */
window.ChefGame.registerCard({
  code: '00050',
  id: 'wok',
  name: '黑铁炒锅',
  icon: '🍳',
  category: 'cookware',
  kind: 'cookware',
  cost: 2,
  cap: 3,
  cookBonus: 1,
  skillCost: 0,
  skillDesc: '休息：拉一个新的顾客进大厅',
  effect: '休息：拉一个新的顾客进大厅。',
  starter: true,
  price: 40,
  canUseSkill: (ctx) => ctx.shared.customerDeck.length > 0,
  effects: [
    {
      timing: 'cookwareSkill',
      optional: false,
      apply: (ctx) => { ctx.summonCustomerFromDeck(); }
    }
  ]
});
