/**
 * 教学关卡提示与聚光灯高亮步骤
 */
window.ChefGame.TUTORIAL_STEPS = {
  "1": [
    "跟随金色高亮框完成新手教学步骤。"
  ],
  "3": [
    "跟随金色高亮框完成 1 次狩猎教学。"
  ]
};
window.ChefGame.COACH_STEPS = [
  {
    "sel": "[data-hand-id=\"tut_t1\"]",
    "msg": "① 点击选中这张【蜜露番茄】（0⚡，美味 2+0）"
  },
  {
    "sel": "[data-hall-id=\"tut_c1\"]",
    "msg": "② 点击大厅里的【饥饿的旅人】（空圈=饱腹2，要求3）"
  },
  {
    "sel": "#btn-act-serve",
    "msg": "③ 点击【上菜】投喂第1口番茄！注意看饱腹圈填满1个，要求 3→1"
  },
  {
    "sel": "[data-hand-id=\"tut_t2\"]",
    "msg": "④ 再选中第2张【蜜露番茄】！"
  },
  {
    "sel": "[data-hall-id=\"tut_c1\"]",
    "msg": "⑤ 再次点击【饥饿的旅人】"
  },
  {
    "sel": "#btn-act-serve",
    "msg": "⑥ 点击【上菜】喂饱他，赢得 5 点客流量！"
  },
  {
    "sel": "#tab-owned",
    "msg": "⑦ 点击【👑 已有】标签页，看看刚才赢得的客人！"
  },
  {
    "sel": "[data-rest-cus]",
    "msg": "⑧ 点击【饥饿的旅人】，在弹窗里选择【休息：获得1精力】！"
  },
  {
    "sel": "[data-hand-id=\"tut_p_tom2\"]",
    "msg": "⑨ 选中备用【蜜露番茄】，准备吃掉它换精力"
  },
  {
    "sel": "#btn-act-discard",
    "msg": "⑩ 点击【弃+2⚡】（教学里即“吃掉食材恢复精力”），凑够 3⚡！"
  },
  {
    "sel": "[data-hand-id=\"tut_p_chk\"]",
    "msg": "⑪ 选中【平原咕咕鸡】（1⚡），准备做硬菜"
  },
  {
    "sel": "[data-hand-id=\"tut_p_sc\"]",
    "msg": "⑫ 再选中【月光葱】（0⚡），与鸡肉触发食谱联动！"
  },
  {
    "sel": "#btn-act-stage",
    "msg": "⑬ 点击【入锅】把两张食材投入【黑铁炒锅】（仅付食材本身1⚡）"
  },
  {
    "sel": "[data-cw-id=\"wok\"]",
    "msg": "⑭ 点击【黑铁炒锅】，在弹窗里点【🔥 烹饪 (2精力)】出锅！"
  },
  {
    "sel": "[data-hand-id=\"tut_p_gin\"]",
    "msg": "⑮ 没精力预约了！先选中【火晶姜】"
  },
  {
    "sel": "#btn-act-discard",
    "msg": "⑯ 吃掉【火晶姜】获得 2⚡！"
  },
  {
    "sel": "[data-hall-id=\"tut_c_lady\"]",
    "msg": "⑰ 点击大厅里的强力贵宾【微服大小姐】（客流10）！"
  },
  {
    "sel": "#btn-reserve-selected",
    "msg": "⑱ 花费 1⚡ 点击【预约】，防止被巴鲁克抢走！"
  },
  {
    "sel": "#btn-end-turn",
    "msg": "⑲ 点击【结束】进入巴鲁克的回合！"
  },
  {
    "sel": "[data-res-id=\"tut_c_lady\"]",
    "msg": "⑳ 点击预约席里的【微服大小姐】！"
  },
  {
    "sel": "#btn-act-serve",
    "msg": "㉑ 点击【上菜】端上发绿光的《月光葱爆肉》，达成 15 客流量获胜！"
  }
];
