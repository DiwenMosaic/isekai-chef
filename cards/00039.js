/**
 * 卡牌代号：00039
 * 卡牌名称：📋 公会接待小姐
 * 分类：顾客
 * 数值：客流+12 | 费用/条件：要求美味11 / 饱腹2
 * 效果：获得时：大厅其他顾客客流量+1。**休息**：大厅1名顾客客流量+2。
 */
window.ChefGame.registerCard({
  "id": "c_reception",
  "name": "公会接待小姐",
  "icon": "📋",
  "traffic": 12,
  "satiety": 2,
  "req": 11,
  "gold": 32,
  "onServe": "buffHall1",
  "restSkill": {
    "id": "buffHall2",
    "label": "休息：大厅1名客流+2",
    "desc": "使大厅随机1名顾客客流量+2。"
  },
  "effect": "获得时：大厅其他顾客客流量+1。**休息**：大厅1名顾客客流量+2。",
  "flavorText": "她的微笑决定着谁能接到最肥美的委托。",
  "code": "00039",
  "category": "customer"
,
  effects: [
    { timing: 'onAcquired', optional: false, apply: (ctx) => { ctx.buffHallTraffic(1); } },
    { timing: 'onRest', optional: false, apply: (ctx) => { if (!ctx.buffRandomHallCustomer(2)) ctx.gainStamina(ctx.seat, 1); } }
  ]
});
