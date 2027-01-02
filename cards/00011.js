/**
 * 卡牌代号：00011
 * 卡牌名称：🧂 精灵秘盐
 * 分类：食材
 * 数值：美味 0+2 | 费用/条件：弃1手牌
 * 效果：使用条件：丢弃1张手牌。上菜后客流量+3，收到的资金翻倍。
 */
window.ChefGame.registerCard({
  "id": "elf_salt",
  "name": "精灵秘盐",
  "icon": "🧂",
  "kind": "ingredient",
  "cost": 0,
  "costType": "discard",
  "discardCost": 1,
  "flavor": "咸",
  "tags": [
    "植物",
    "秘料"
  ],
  "baseVal": 0,
  "cookBonus": 2,
  "copyCount": 2,
  "trafficBonusOnServe": 3,
  "doubleGoldOnServe": true,
  "effect": "使用条件：丢弃1张手牌。上菜后客流量+3，收到的资金翻倍。",
  "flavorText": "精灵族秘藏的古树结晶，一撮即可令佳肴升华。",
  "code": "00011",
  "category": "ingredient"
,
  effects: [
    {
      timing: 'onServed',
      optional: false,
      apply: (ctx) => {
        ctx.pendingTraffic(3);
        if (ctx.markDoubleGold) ctx.markDoubleGold();
      }
    }
  ]
});
