/**
 * 卡牌代号：00051
 * 卡牌名称：🍲 秘银砂锅
 * 分类：厨具卡（初始厨具）
 * 数值：烹饪费用 2 精力 | 容量 2 | 烹饪加成 +0
 * 效果：常驻特性：用此锅烹饪的菜肴上菜后抽 1 张牌。
 */
window.ChefGame.registerCard({
  code: '00051',
  id: 'claypot',
  name: '秘银砂锅',
  icon: '🍲',
  category: 'cookware',
  kind: 'cookware',
  cost: 2,
  cap: 2,
  cookBonus: 0,
  skillCost: 0,
  skillDesc: '常驻：用此锅烹饪的菜肴上菜后抽 1 张牌',
  effect: '常驻：用此锅烹饪的菜肴上菜后抽 1 张牌。',
  starter: true,
  price: 45,
  effects: [
    {
      timing: 'cookwareServed',
      optional: false,
      apply: (ctx) => { ctx.draw(ctx.seat, 1); }
    }
  ]
});
