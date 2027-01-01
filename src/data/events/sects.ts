import type { EventStep } from '../../types.ts';
import type { GameEventIds } from './ids.ts';
import { BALANCE } from '../../config/balance.ts';

const DING_AMBUSH_STEPS: EventStep<GameEventIds>[] = [
  { type: 'setFlag', flag: 'leigu_ding_triggered', value: true },
  { type: 'dialogue', speaker: 'char.ding_chunqiu.name', enemyProfile: 'ding_chunqiu', text: 'ev.leigu_event.ding_ambush' },
  { type: 'startBattle', battleId: 'leigu_zhenlong_battle' },
];

export const SECT_EVENTS = {
  // === 门派与支线 ===
  fuwei_event: [
    {
      type: 'checkFlag',
      flag: 'fuwei_extorted',
      onTrue: [
        { type: 'dialogue', speaker: 'char.lin_pingzhi.name', profile: 'lin_pingzhi', text: 'ev.fuwei_event.after_extort' },
      ],
      onFalse: [
        {
          type: 'checkFlag',
          flag: 'fuwei_done',
          onFalse: [
            { type: 'dialogue', speaker: 'char.lin_pingzhi.name', profile: 'lin_pingzhi', text: 'ev.fuwei_event.line_4' },
            {
              type: 'choice',
              options: [
                { label: 'ev.fuwei_event.opt_5', actions: [{ type: 'startBattle', battleId: 'fuwei_bandits' }] },
                {
                  label: 'ev.fuwei_event.opt_6',
                  actions: [
                    { type: 'changeMorality', delta: -8 },
                    { type: 'giveItem', itemId: 'manual_bixie', qty: 1 },
                    { type: 'setFlag', flag: 'fuwei_extorted', value: true },
                    { type: 'dialogue', speaker: 'char.lin_pingzhi.name', profile: 'lin_pingzhi', text: 'ev.fuwei_event.line_8' },
                  ],
                },
                { label: 'ev.fuwei_event.opt_9', actions: [] },
              ],
            },
          ],
          onTrue: [{ type: 'dialogue', speaker: 'char.lin_pingzhi.name', profile: 'lin_pingzhi', text: 'ev.fuwei_event.line_2' }],
        },
      ],
    },
  ],

  shaolin_event: [
    {
      type: 'checkMorality',
      op: 'gte',
      value: BALANCE.morality.righteousThreshold,
      onTrue: [
        {
          type: 'checkFlag',
          flag: 'fallen_to_evil',
          onTrue: [
            { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.shaolin_event.evil_refuse_blessing' },
          ],
          onFalse: [
            {
              type: 'checkFlag',
              flag: 'shaolin_blessing_done',
              onFalse: [
                { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.shaolin_event.line_2' },
                { type: 'giveItem', itemId: 'jiuhua_pill', qty: 1 },
                { type: 'changeMorality', delta: 2 },
                { type: 'setFlag', flag: 'shaolin_blessing_done', value: true },
              ],
            },
            { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.shaolin_event.line_4' },
          ],
        },
      ],
      onFalse: [
        {
          type: 'checkMorality',
          op: 'lt',
          value: BALANCE.morality.evilThreshold,
          onTrue: [
            { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.shaolin_event.line_6' },
          ],
          onFalse: [
            { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.shaolin_event.line_8' },
          ],
        },
      ],
    },
    {
      type: 'checkSparringGate',
      gateId: 'shaolin_spar',
      onTooStrong: [
        {
          type: 'dialogue',
          speaker: 'char.monk_guide.name',
          profile: 'monk_guide',
          text: 'ev.shaolin_event.line_17',
        },
      ],
      onAllowed: [
        {
          type: 'choice',
          options: [
            { label: 'ev.shaolin_event.opt_9', actions: [{ type: 'startBattle', battleId: 'shaolin_spar' }] },
            { label: 'ev.shaolin_event.opt_15', actions: [] },
          ],
        },
      ],
    },
  ],

  wudang_event: [
    {
      type: 'checkSparringGate',
      gateId: 'wudang_spar',
      onTooWeak: [
        {
          type: 'dialogue',
          speaker: 'char.zhang_sanfeng.name',
          enemyProfile: 'zhang_sanfeng',
          text: 'ev.wudang_event.line_6',
        },
        {
          type: 'choice',
          options: [
            {
              label: 'ev.wudang_event.opt_insights',
              actions: [
                {
                  type: 'dialogue',
                  speaker: 'char.zhang_sanfeng.name',
                  enemyProfile: 'zhang_sanfeng',
                  text: 'ev.wudang_event.insight_1',
                },
                {
                  type: 'dialogue',
                  speaker: 'char.zhang_sanfeng.name',
                  enemyProfile: 'zhang_sanfeng',
                  text: 'ev.wudang_event.insight_2',
                },
              ],
            },
            { label: 'ev.wudang_event.opt_4', actions: [] },
          ],
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: 'char.zhang_sanfeng.name', enemyProfile: 'zhang_sanfeng', text: 'ev.wudang_event.line_2' },
        {
          type: 'choice',
          options: [
            { label: 'ev.wudang_event.opt_3', actions: [{ type: 'startBattle', battleId: 'wudang_spar' }] },
            {
              label: 'ev.wudang_event.opt_insights',
              actions: [
                {
                  type: 'dialogue',
                  speaker: 'char.zhang_sanfeng.name',
                  enemyProfile: 'zhang_sanfeng',
                  text: 'ev.wudang_event.insight_1',
                },
                {
                  type: 'dialogue',
                  speaker: 'char.zhang_sanfeng.name',
                  enemyProfile: 'zhang_sanfeng',
                  text: 'ev.wudang_event.insight_2',
                },
              ],
            },
            { label: 'ev.wudang_event.opt_4', actions: [] },
          ],
        },
      ],
    },
  ],

  huashan_sect_event: [
    {
      type: 'checkFlag',
      flag: 'book_08_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.huashan_disciple.name', profile: 'huashan_disciple', text: 'ev.huashan_sect_event.line_2' },
      ],
      onTrue: [
        { type: 'dialogue', speaker: 'char.huashan_disciple.name', profile: 'huashan_disciple', text: 'ev.huashan_sect_event.post_heimu' },
      ],
    },
  ],

  feng_qingyang_event: [
    {
      type: 'checkSparringGate',
      gateId: 'feng_qingyang_spar',
      onTooWeak: [
        {
          type: 'dialogue',
          speaker: 'char.feng_qingyang.name',
          enemyProfile: 'feng_qingyang',
          text: 'ev.feng_qingyang_event.line_11',
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: 'char.feng_qingyang.name', enemyProfile: 'feng_qingyang', text: 'ev.feng_qingyang_event.line_2' },
        {
          type: 'choice',
          options: [
            { label: 'ev.feng_qingyang_event.opt_3', actions: [{ type: 'startBattle', battleId: 'feng_qingyang_spar' }] },
            {
              label: 'ev.feng_qingyang_event.opt_4',
              actions: [
                {
                  type: 'dialogue',
                  speaker: 'char.feng_qingyang.name',
                  enemyProfile: 'feng_qingyang',
                  text: 'ev.feng_qingyang_event.line_6',
                },
                {
                  type: 'dialogue',
                  speaker: 'char.feng_qingyang.name',
                  enemyProfile: 'feng_qingyang',
                  text: 'ev.feng_qingyang_event.line_8',
                },
              ],
            },
            { label: 'ev.feng_qingyang_event.opt_9', actions: [] },
          ],
        },
      ],
    },
  ],

  leigu_event: [
    {
      type: 'checkFlag',
      flag: 'leigu_done',
      onFalse: [
        {
          type: 'checkFlag',
          flag: 'leigu_ding_triggered',
          onTrue: [
            { type: 'dialogue', speaker: 'char.ding_chunqiu.name', enemyProfile: 'ding_chunqiu', text: 'ev.leigu_event.ding_return' },
            {
              type: 'choice',
              options: [
                { label: 'ev.leigu_event.ding_fight', actions: [{ type: 'startBattle', battleId: 'leigu_zhenlong_battle' }] },
                { label: 'ev.leigu_event.ding_retreat', actions: [] },
              ],
            },
          ],
          onFalse: [
            {
              type: 'checkParty',
              companionId: 'xu_zhu',
              onTrue: [
                { type: 'dialogue', speaker: 'char.su_xinghe.name', profile: 'su_xinghe', text: 'ev.leigu_event.xuzhu_solve' },
                { type: 'giveItem', itemId: 'manual_six_meridian', qty: 1 },
                { type: 'giveItem', itemId: 'jiuhua_pill', qty: 2 },
                { type: 'changeMorality', delta: 2 },
                { type: 'setFlag', flag: 'leigu_done', value: true },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'char.su_xinghe.name', profile: 'su_xinghe', text: 'ev.leigu_event.puzzle_intro' },
                {
                  type: 'choice',
                  prompt: 'ev.leigu_event.puzzle_q1',
                  options: [
                    { label: 'ev.leigu_event.puzzle_q1_wrong_a', actions: DING_AMBUSH_STEPS },
                    {
                      label: 'ev.leigu_event.puzzle_q1_right',
                      actions: [
                        {
                          type: 'choice',
                          prompt: 'ev.leigu_event.puzzle_q2',
                          options: [
                            { label: 'ev.leigu_event.puzzle_q2_wrong_a', actions: DING_AMBUSH_STEPS },
                            { label: 'ev.leigu_event.puzzle_q2_wrong_b', actions: DING_AMBUSH_STEPS },
                            {
                              label: 'ev.leigu_event.puzzle_q2_right',
                              actions: [
                                {
                                  type: 'choice',
                                  prompt: 'ev.leigu_event.puzzle_q3',
                                  options: [
                                    {
                                      label: 'ev.leigu_event.puzzle_q3_right',
                                      actions: [
                                        {
                                          type: 'checkMorality',
                                          op: 'lt',
                                          value: BALANCE.morality.evilThreshold,
                                          onTrue: [
                                            { type: 'dialogue', speaker: 'char.su_xinghe.name', profile: 'su_xinghe', text: 'ev.leigu_event.line_4' },
                                            { type: 'giveItem', itemId: 'manual_poison', qty: 1 },
                                            { type: 'giveItem', itemId: 'manual_six_meridian', qty: 1 },
                                            { type: 'giveItem', itemId: 'heiyu_ointment', qty: 1 },
                                            { type: 'setFlag', flag: 'leigu_done', value: true },
                                          ],
                                          onFalse: [
                                            { type: 'dialogue', speaker: 'char.su_xinghe.name', profile: 'su_xinghe', text: 'ev.leigu_event.line_6' },
                                            { type: 'giveItem', itemId: 'manual_six_meridian', qty: 1 },
                                            { type: 'giveItem', itemId: 'jiuhua_pill', qty: 2 },
                                            { type: 'changeMorality', delta: 2 },
                                            { type: 'setFlag', flag: 'leigu_done', value: true },
                                          ],
                                        },
                                      ],
                                    },
                                    { label: 'ev.leigu_event.puzzle_q3_wrong_a', actions: DING_AMBUSH_STEPS },
                                    { label: 'ev.leigu_event.puzzle_q3_wrong_b', actions: DING_AMBUSH_STEPS },
                                  ],
                                },
                              ],
                            },
                          ],
                        },
                      ],
                    },
                    { label: 'ev.leigu_event.puzzle_q1_wrong_b', actions: DING_AMBUSH_STEPS },
                    { label: 'ev.leigu_event.puzzle_force', actions: DING_AMBUSH_STEPS },
                    { label: 'ev.leigu_event.puzzle_leave', actions: [] },
                  ],
                },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.su_xinghe.name', profile: 'su_xinghe', text: 'ev.leigu_event.line_2' }],
    },
  ],

  pili_event: [
    {
      type: 'checkFlag',
      flag: 'pili_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.pili_master.name', profile: 'pili_master', text: 'ev.pili_event.line_4' },
        { type: 'giveItem', itemId: 'pili_bomb', qty: 4 },
        { type: 'changeMorality', delta: 2 },
        { type: 'setFlag', flag: 'pili_done', value: true },
      ],
      onTrue: [
        { type: 'dialogue', speaker: 'char.pili_master.name', profile: 'pili_master', text: 'ev.pili_event.line_2' },
        {
          type: 'choice',
          prompt: 'ev.pili_event.shop_prompt',
          repeat: true,
          showSilver: true,
          options: [
            {
              label: 'ev.pili_event.buy_bomb',
              actions: [
                {
                  type: 'spendSilver',
                  amount: BALANCE.piliShop.piliBombPackPrice,
                  onSuccess: [{ type: 'giveItem', itemId: 'pili_bomb', qty: 4 }],
                  onFail: [{ type: 'toast', text: 'ev.beichou_talk.toast_10' }],
                },
              ],
            },
            {
              label: 'ev.pili_event.buy_hansha',
              actions: [
                {
                  type: 'spendSilver',
                  amount: BALANCE.piliShop.hanshaPackPrice,
                  onSuccess: [{ type: 'giveItem', itemId: 'hansha_sheying', qty: 4 }],
                  onFail: [{ type: 'toast', text: 'ev.beichou_talk.toast_10' }],
                },
              ],
            },
            {
              label: 'ev.pili_event.buy_feihuang',
              actions: [
                {
                  type: 'spendSilver',
                  amount: BALANCE.piliShop.feihuangPackPrice,
                  onSuccess: [{ type: 'giveItem', itemId: 'feihuang_shi', qty: 8 }],
                  onFail: [{ type: 'toast', text: 'ev.beichou_talk.toast_10' }],
                },
              ],
            },
            { label: 'ev.beichou_talk.opt_20', exitLoop: true, actions: [] },
          ],
        },
      ],
    },
  ],

  binghuo_event: [
    {
      type: 'checkFlag',
      flag: 'binghuo_reunion_done',
      onTrue: [
        { type: 'dialogue', speaker: 'char.xie_xun.name', profile: 'xie_xun', text: 'ev.binghuo_event.line_2' },
      ],
      onFalse: [
        {
          type: 'checkParty',
          companionId: 'zhang_wuji',
          onTrue: [
            { type: 'dialogue', speaker: 'char.xie_xun.name', profile: 'xie_xun', text: 'ev.binghuo_event.reunion' },
            {
              type: 'checkFlag',
              flag: 'binghuo_done',
              onFalse: [
                { type: 'changeMorality', delta: 2 },
                { type: 'setFlag', flag: 'binghuo_done', value: true },
              ],
            },
            { type: 'changeMorality', delta: 2 },
            { type: 'setFlag', flag: 'binghuo_reunion_done', value: true },
            { type: 'dialogue', speaker: 'char.xie_xun.name', profile: 'xie_xun', text: 'ev.binghuo_event.bright_peak_clue' },
          ],
          onFalse: [
            {
              type: 'checkFlag',
              flag: 'binghuo_done',
              onTrue: [
                { type: 'dialogue', speaker: 'char.xie_xun.name', profile: 'xie_xun', text: 'ev.binghuo_event.need_wuji' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'char.xie_xun.name', profile: 'xie_xun', text: 'ev.binghuo_event.line_4' },
                { type: 'changeMorality', delta: 2 },
                { type: 'setFlag', flag: 'binghuo_done', value: true },
                { type: 'dialogue', speaker: 'char.xie_xun.name', profile: 'xie_xun', text: 'ev.binghuo_event.need_wuji_clue' },
              ],
            },
          ],
        },
      ],
    },
  ],

  saodi_spar_event: [
    {
      type: 'checkSparringGate',
      gateId: 'saodi_spar',
      onTooWeak: [
        {
          type: 'dialogue',
          speaker: 'char.saodi_monk.name',
          enemyProfile: 'saodi_monk',
          text: 'ev.saodi_spar_event.line_6',
        },
      ],
      onAllowed: [
        {
          type: 'dialogue',
          speaker: 'char.saodi_monk.name',
          enemyProfile: 'saodi_monk',
          text: 'ev.saodi_spar_event.line_2',
        },
        {
          type: 'choice',
          options: [
            { label: 'ev.saodi_spar_event.opt_3', actions: [{ type: 'startBattle', battleId: 'saodi_spar' }] },
            { label: 'ev.saodi_spar_event.opt_4', actions: [] },
          ],
        },
      ],
    },
  ],

  zuoyou_event: [
    {
      type: 'checkFlag',
      flag: 'zuoyou_given',
      onFalse: [
        { type: 'dialogue', speaker: 'char.zhou_botong.name', profile: 'zhou_botong', text: 'ev.zuoyou_event.line_6' },
        { type: 'giveItem', itemId: 'manual_zuoyou', qty: 1 },
        { type: 'setFlag', flag: 'zuoyou_given', value: true },
      ],
      onTrue: [
        { type: 'dialogue', speaker: 'char.zhou_botong.name', profile: 'zhou_botong', text: 'ev.zuoyou_event.line_2' },
        {
          type: 'choice',
          options: [
            { label: 'ev.zuoyou_event.opt_3', actions: [{ type: 'startBattle', battleId: 'zhou_botong_spar' }] },
            { label: 'ev.zuoyou_event.opt_4', actions: [] },
          ],
        },
      ],
    },
  ]
} satisfies Record<string, EventStep<GameEventIds>[]>;
