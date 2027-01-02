/**
 * 卡牌代号：00017
 * 卡牌名称：🏹 猎手直觉
 * 分类：能力卡
 * 数值：能力卡 | 费用/条件：1精力
 * 效果：获得1精力，抽1张牌。若处于狩猎状态，对当前野生动物造成1点伤害。
 */
window.ChefGame.registerCard({
  "id": "hunter_instinct",
  "name": "猎手直觉",
  "icon": "🏹",
  "kind": "ability",
  "cost": 1,
  "copyCount": 2,
  "onlyStage2Plus": true,
  "effect": "获得1精力，抽1张牌。若处于狩猎状态，对当前野生动物造成1点伤害。",
  "code": "00017",
  "category": "ability"
,
  effects: [
    {
      timing: 'onPlay',
      optional: false,
      apply: (ctx) => {
        ctx.gainStamina(ctx.seat, 1);
        ctx.draw(ctx.seat, 1);
        ctx.dealHuntDamage(ctx.seat, 1);
      }
    }
  ]
});
