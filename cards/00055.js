/**
 * 卡牌代号：00055
 * 卡牌名称：🫕 星辉炖锅
 * 分类：厨具卡（强效烹饪）
 * 数值：烹饪费用 2 精力 | 容量 2 | 烹饪加成 +2
 * 效果：常驻：用此锅烹饪的菜肴上菜后抽 1 张牌并获得 1 精力。
 */
window.ChefGame.registerCard({
  code: '00055',
  id: 'star_cauldron',
  name: '星辉炖锅',
  icon: '🫕',
  category: 'cookware',
  kind: 'cookware',
  cost: 2,
  cap: 2,
  cookBonus: 2,
  skillCost: 0,
  skillDesc: '常驻：用此锅烹饪的菜肴上菜后抽 1 张牌并获得 1 精力',
  effect: '常驻：用此锅烹饪的菜肴上菜后抽 1 张牌并获得 1 精力。',
  tags: ['烹饪特化'],
  starter: false,
  price: 150,
  effects: [
    {
      timing: 'cookwareServed',
      optional: false,
      apply: (ctx) => {
        ctx.draw(ctx.seat, 1);
        ctx.gainStamina(ctx.seat, 1);
      }
    }
  ]
});
