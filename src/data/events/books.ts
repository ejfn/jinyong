import type { EventStep } from '../../types.ts';
import type { GameEventIds } from './ids.ts';
import { BALANCE } from '../../config/balance.ts';

export const BOOK_EVENTS = {
  // === 十四天书主线任务 (book_01 .. book_14) ===
  book_01_event: [
    {
      type: 'checkFlag',
      flag: 'book_01_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.miao_renfeng.name', enemyProfile: 'miao_renfeng', text: 'ev.book_01_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_01_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_01_battle' }] },
            { label: 'ev.book_01_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.miao_renfeng.name', enemyProfile: 'miao_renfeng', text: 'ev.book_01_event.line_2' }],
    },
  ],

  book_02_event: [
    {
      type: 'checkFlag',
      flag: 'book_02_done',
      onFalse: [
        {
          type: 'checkItem',
          itemId: 'chuangwang_blade',
          onTrue: [
            { type: 'dialogue', speaker: 'char.tian_guinong.name', enemyProfile: 'tian_guinong', text: 'ev.book_02_event.line_4' },
            { type: 'startBattle', battleId: 'book_02_battle' },
          ],
          onFalse: [
            { type: 'dialogue', speaker: 'char.tian_guinong.name', enemyProfile: 'tian_guinong', text: 'ev.book_02_event.line_6' },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'ev.book_02_event.speaker_1', profile: 'stone_statue', text: 'ev.book_02_event.line_2' }],
    },
  ],

  book_03_event: [
    {
      type: 'checkFlag',
      flag: 'book_03_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.xuedao_laozu.name', enemyProfile: 'xuedao_laozu', text: 'ev.book_03_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_03_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_03_battle' }] },
            { label: 'ev.book_03_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'ev.book_03_event.speaker_1', profile: 'stone_statue', text: 'ev.book_03_event.line_2' }],
    },
  ],

  book_04_event: [
    {
      type: 'checkFlag',
      flag: 'book_04_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.murong_fu.name', enemyProfile: 'murong_fu', text: 'ev.book_04_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_04_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_04_battle' }] },
            { label: 'ev.book_04_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.murong_fu.name', enemyProfile: 'murong_fu', text: 'ev.book_04_event.line_2' }],
    },
  ],

  book_05_event: [
    {
      type: 'checkFlag',
      flag: 'book_05_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.guo_jing.name', companionId: 'guo_jing', text: 'ev.book_05_event.line_12' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_05_event.opt_13', actions: [{ type: 'startBattle', battleId: 'book_05_battle' }] },
            { label: 'ev.book_05_event.opt_14', actions: [] },
          ],
        },
      ],
      onTrue: [
        {
          type: 'checkParty',
          companionId: 'guo_jing',
          onFalse: [
            {
              type: 'checkMorality',
              op: 'gte',
              value: BALANCE.recruitment.guoJingMinMorality,
              onFalse: [
                { type: 'dialogue', speaker: 'char.guo_jing.name', companionId: 'guo_jing', text: 'ev.book_05_event.line_10' },
              ],
              onTrue: [
                {
                  type: 'checkBooks',
                  count: BALANCE.recruitment.guoJingMinBooks,
                  onFalse: [
                    { type: 'dialogue', speaker: 'char.guo_jing.name', companionId: 'guo_jing', text: 'ev.book_05_event.line_8' },
                  ],
                  onTrue: [
                    { type: 'dialogue', speaker: 'char.guo_jing.name', companionId: 'guo_jing', text: 'ev.book_05_event.line_4' },
                    {
                      type: 'choice',
                      options: [
                        {
                          label: 'ev.book_05_event.opt_5',
                          actions: [
                            {
                              type: 'recruit',
                              companionId: 'guo_jing',
                              onSuccess: [{ type: 'setFlag', flag: 'recruited_guo_jing', value: true }],
                            },
                          ],
                        },
                        { label: 'ev.book_05_event.opt_6', actions: [] },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
          onTrue: [{ type: 'dialogue', speaker: 'char.guo_jing.name', companionId: 'guo_jing', text: 'ev.book_05_event.line_2' }],
        },
      ],
    },
  ],

  book_06_event: [
    {
      type: 'checkFlag',
      flag: 'book_06_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.gaochang_guardian.name', enemyProfile: 'gaochang_guardian', text: 'ev.book_06_event.line_8' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_06_event.opt_9', actions: [{ type: 'startBattle', battleId: 'book_06_battle' }] },
            { label: 'ev.book_06_event.opt_10', actions: [] },
          ],
        },
      ],
      onTrue: [
        {
          type: 'checkFlag',
          flag: 'gaochang_secret_opened',
          onFalse: [
            {
              type: 'checkItem',
              itemId: 'goat_scroll',
              onTrue: [
                { type: 'removeItem', itemId: 'goat_scroll', qty: 1 },
                { type: 'setFlag', flag: 'gaochang_secret_opened', value: true },
                { type: 'giveItem', itemId: 'heiyu_ointment', qty: 2 },
                { type: 'giveItem', itemId: 'tianwang_pill', qty: 1 },
                { type: 'dialogue', speaker: 'char.gaochang_guardian.name', enemyProfile: 'gaochang_guardian', text: 'ev.book_06_event.line_4' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'char.gaochang_guardian.name', enemyProfile: 'gaochang_guardian', text: 'ev.book_06_event.line_6' },
              ],
            },
          ],
          onTrue: [
            { type: 'dialogue', speaker: 'char.gaochang_guardian.name', enemyProfile: 'gaochang_guardian', text: 'ev.book_06_event.line_2' },
          ],
        },
      ],
    },
  ],

  book_07_event: [
    {
      type: 'checkFlag',
      flag: 'book_07_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.hong_antong.name', enemyProfile: 'hong_antong', text: 'ev.book_07_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_07_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_07_battle' }] },
            { label: 'ev.book_07_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'ev.book_07_event.speaker_1', profile: 'stone_statue', text: 'ev.book_07_event.line_2' }],
    },
  ],

  book_08_event: [
    {
      type: 'checkFlag',
      flag: 'book_08_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.dongfang_bubai.name', enemyProfile: 'dongfang_bubai', text: 'ev.book_08_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_08_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_08_battle' }] },
            { label: 'ev.book_08_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'loc.heimu_cliff.name', profile: 'stone_statue', text: 'ev.book_08_event.line_2' }],
    },
  ],

  book_09_event: [
    {
      type: 'checkFlag',
      flag: 'book_09_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.kasli.name', profile: 'kasli', text: 'ev.book_09_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_09_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_09_battle' }] },
            { label: 'ev.book_09_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [
        { type: 'dialogue', speaker: 'char.kasli.name', profile: 'kasli', text: 'ev.book_09_event.line_2' },
        {
          type: 'checkFlag',
          flag: 'gaochang_discovered',
          onFalse: [
            { type: 'dialogue', speaker: 'char.kasli.name', profile: 'kasli', text: 'ev.book_09_event.gaochang_clue' },
          ],
        },
      ],
    },
  ],

  book_10_event: [
    {
      type: 'checkFlag',
      flag: 'book_10_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.book_10_event.xl_intro' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_10_event.opt_13', actions: [{ type: 'startBattle', battleId: 'book_10_battle' }] },
            { label: 'ev.book_05_event.opt_14', actions: [] },
          ],
        },
      ],
      onTrue: [
        {
          type: 'checkParty',
          companionId: 'xiao_longnv',
          onTrue: [
            { type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.recruit_xiaolongnv.line_2' },
          ],
          onFalse: [
            {
              type: 'checkFlag',
              flag: 'yang_guo_cured',
              onFalse: [
                {
                  type: 'checkBooks',
                  count: BALANCE.recruitment.xiaoLongnvMinBooks,
                  onFalse: [
                    { type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.book_10_event.xl_wait_yangguo' },
                  ],
                  onTrue: [
                    { type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.book_10_event.xl_recruit' },
                    {
                      type: 'choice',
                      options: [
                        {
                          label: 'ev.recruit_xiaolongnv.opt_5',
                          actions: [
                            {
                              type: 'recruit',
                              companionId: 'xiao_longnv',
                              onSuccess: [{ type: 'setFlag', flag: 'recruited_xiaolongnv', value: true }],
                            },
                          ],
                        },
                        { label: 'ev.recruit_wang_yuyan.opt_6', actions: [] },
                      ],
                    },
                  ],
                },
              ],
              onTrue: [
                {
                  type: 'checkBooks',
                  count: BALANCE.recruitment.xiaoLongnvMinBooks,
                  onFalse: [
                    { type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.book_10_event.xl_reunited_wait' },
                  ],
                  onTrue: [
                    {
                      type: 'checkParty',
                      companionId: 'yang_guo',
                      onTrue: [
                        { type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.book_10_event.xl_reunited_join' },
                        {
                          type: 'choice',
                          options: [
                            {
                              label: 'ev.recruit_xiaolongnv.opt_5',
                              actions: [
                                {
                                  type: 'recruit',
                                  companionId: 'xiao_longnv',
                                  onSuccess: [{ type: 'setFlag', flag: 'recruited_xiaolongnv', value: true }],
                                },
                              ],
                            },
                            { label: 'ev.recruit_wang_yuyan.opt_6', actions: [] },
                          ],
                        },
                      ],
                      onFalse: [
                        { type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.book_10_event.xl_reunited_pair' },
                        {
                          type: 'choice',
                          options: [
                            {
                              label: 'ev.book_10_event.opt_pair',
                              actions: [
                                {
                                  type: 'recruit',
                                  companionId: 'xiao_longnv',
                                  onSuccess: [
                                    { type: 'setFlag', flag: 'recruited_xiaolongnv', value: true },
                                    { type: 'setFlag', flag: 'recruited_yang_guo', value: true },
                                  ],
                                },
                              ],
                            },
                            { label: 'ev.recruit_wang_yuyan.opt_6', actions: [] },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],

  book_11_event: [
    {
      type: 'checkFlag',
      flag: 'book_11_done',
      onFalse: [
        {
          type: 'checkItem',
          itemId: 'shangshan_token',
          onFalse: [
            { type: 'dialogue', speaker: 'char.longmu_master.name', enemyProfile: 'longmu_master', text: 'ev.book_11_event.need_token' },
          ],
          onTrue: [
            { type: 'dialogue', speaker: 'char.longmu_master.name', enemyProfile: 'longmu_master', text: 'ev.book_11_event.line_4' },
            {
              type: 'choice',
              options: [
                { label: 'ev.book_11_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_11_battle' }] },
                { label: 'ev.book_09_event.opt_6', actions: [] },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.longmu_master.name', enemyProfile: 'longmu_master', text: 'ev.book_11_event.line_2' }],
    },
  ],

  book_12_event: [
    {
      type: 'checkFlag',
      flag: 'book_12_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.cheng_kun.name', enemyProfile: 'cheng_kun', text: 'ev.book_12_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_12_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_12_battle' }] },
            { label: 'ev.book_12_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'loc.bright_peak.name', profile: 'stone_statue', text: 'ev.book_12_event.line_2' }],
    },
  ],

  book_13_event: [
    {
      type: 'checkFlag',
      flag: 'book_13_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.yuan_chengzhi.name', enemyProfile: 'yuan_chengzhi', text: 'ev.book_13_event.line_10' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_13_event.opt_11', actions: [{ type: 'startBattle', battleId: 'book_13_battle' }] },
            { label: 'ev.book_05_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [
        {
          type: 'checkParty',
          companionId: 'yuan_chengzhi',
          onFalse: [
            {
              type: 'checkBooks',
              count: BALANCE.recruitment.yuanChengzhiMinBooks,
              onFalse: [
                { type: 'dialogue', speaker: 'char.yuan_chengzhi.name', companionId: 'yuan_chengzhi', text: 'ev.book_13_event.line_8' },
              ],
              onTrue: [
                { type: 'dialogue', speaker: 'char.yuan_chengzhi.name', companionId: 'yuan_chengzhi', text: 'ev.book_13_event.line_4' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: 'ev.book_13_event.opt_5',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'yuan_chengzhi',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_yuan_chengzhi', value: true }],
                        },
                      ],
                    },
                    { label: 'ev.book_10_event.opt_8', actions: [] },
                  ],
                },
              ],
            },
          ],
          onTrue: [{ type: 'dialogue', speaker: 'char.yuan_chengzhi.name', companionId: 'yuan_chengzhi', text: 'ev.book_13_event.line_2' }],
        },
      ],
    },
  ],

  book_14_event: [
    {
      type: 'checkFlag',
      flag: 'book_14_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.yuanyang_guard.name', enemyProfile: 'yuanyang_guard', text: 'ev.book_14_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_14_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_14_battle' }] },
            { label: 'ev.book_14_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.yuanyang_guard.name', enemyProfile: 'yuanyang_guard', text: 'ev.book_14_event.line_2' }],
    },
  ]
} satisfies Record<string, EventStep<GameEventIds>[]>;
