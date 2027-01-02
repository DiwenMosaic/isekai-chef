/**
 * 卡牌代号：00054
 * 卡牌名称：♨️ 龙鳞烤炉
 * 分类：厨具卡（强效烹饪）
 * 数值：烹饪费用 2 精力 | 容量 2 | 烹饪加成 +4
 * 效果：常驻：烹饪美味加成固定 +4（没有主动技能）。
 */
window.ChefGame.registerCard({
  code: '00054',
  id: 'dragon_oven',
  name: '龙鳞烤炉',
  icon: '♨️',
  category: 'cookware',
  kind: 'cookware',
  cost: 2,
  cap: 2,
  cookBonus: 4,
  skillCost: 0,
  skillDesc: '常驻：烹饪美味加成 +4',
  effect: '常驻：用此厨具烹饪的菜肴美味固定 +4。',
  tags: ['烹饪特化'],
  starter: false,
  price: 120,
  effects: []
});
