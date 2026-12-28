import type { EventStep } from '../../types.ts';
import type { GameEventIds } from './ids.ts';
import { BALANCE } from '../../config/balance.ts';

export const LANDMARK_EVENTS = {
  // === 新增核心地标（#53） ===
  beichou_talk: [
    { type: 'dialogue', speaker: 'char.beichou.name', profile: 'beichou', text: 'ev.beichou_talk.line_2' },
    {
      type: 'choice',
      options: [
        {
          label: 'ev.beichou_talk.opt_3',
          actions: [{ type: 'buyBookIntel', tier: 'early', speaker: 'char.beichou.name', profile: 'beichou' }],
        },
        {
          label: 'ev.beichou_talk.opt_4',
          actions: [{ type: 'buyBookIntel', tier: 'mid', speaker: 'char.beichou.name', profile: 'beichou' }],
        },
        {
          label: 'ev.beichou_talk.opt_5',
          actions: [{ type: 'buyBookIntel', tier: 'late', speaker: 'char.beichou.name', profile: 'beichou' }],
        },
        {
          label: 'ev.beichou_talk.opt_6',
          actions: [
            {
              type: 'choice',
              prompt: 'ev.beichou_talk.prompt_7',
              repeat: true,
              showSilver: true,
              options: [
                {
                  label: 'ev.beichou_talk.opt_8',
                  actions: [
                    {
                      type: 'spendSilver',
                      amount: BALANCE.intel.rareGoods.tianwangPillPrice,
                      onSuccess: [{ type: 'giveItem', itemId: 'tianwang_pill', qty: 2 }],
                      onFail: [{ type: 'toast', text: 'ev.beichou_talk.toast_10' }],
                    },
                  ],
                },
                {
                  label: 'ev.beichou_talk.opt_11',
                  actions: [
                    {
                      type: 'spendSilver',
                      amount: BALANCE.intel.rareGoods.shengshengPillPrice,
                      onSuccess: [{ type: 'giveItem', itemId: 'shengsheng_pill', qty: 2 }],
                      onFail: [{ type: 'toast', text: 'ev.beichou_talk.toast_10' }],
                    },
                  ],
                },
                {
                  label: 'ev.beichou_talk.opt_14',
                  actions: [
                    {
                      type: 'spendSilver',
                      amount: BALANCE.intel.rareGoods.piliBombPackPrice,
                      onSuccess: [{ type: 'giveItem', itemId: 'pili_bomb', qty: 6 }],
                      onFail: [{ type: 'toast', text: 'ev.beichou_talk.toast_10' }],
                    },
                  ],
                },
                {
                  label: 'ev.beichou_talk.opt_17',
                  actions: [
                    {
                      type: 'spendSilver',
                      amount: BALANCE.intel.rareGoods.bingpoNeedlePackPrice,
                      onSuccess: [{ type: 'giveItem', itemId: 'bingpo_needle', qty: 6 }],
                      onFail: [{ type: 'toast', text: 'ev.beichou_talk.toast_10' }],
                    },
                  ],
                },
                { label: 'ev.beichou_talk.opt_20', exitLoop: true, actions: [] },
              ],
            },
          ],
        },
        {
          label: 'ev.beichou_talk.opt_21',
          actions: [{ type: 'showRumor', speaker: 'char.beichou.name', profile: 'beichou' }],
        },
        {
          label: 'ev.nanxian_talk.opt_17',
          actions: [{ type: 'showWhereabouts', speaker: 'char.beichou.name', profile: 'beichou' }],
        },
        {
          label: 'ev.nanxian_talk.opt_18',
          actions: [],
        },
      ],
    },
  ],

  xueshan_sect_event: [
    {
      type: 'checkFlag',
      flag: 'book_04_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.xueshan_sect_event.line_6' },
        {
          type: 'choice',
          options: [
            { label: 'ev.xueshan_sect_event.opt_7', actions: [{ type: 'startBattle', battleId: 'xueshan_monk_spar' }] },
            { label: 'ev.xueshan_sect_event.opt_4', actions: [] },
          ],
        },
      ],
      onTrue: [
        { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.xueshan_sect_event.line_2' },
        {
          type: 'choice',
          options: [
            { label: 'ev.xueshan_sect_event.opt_3', actions: [{ type: 'startBattle', battleId: 'xueshan_spar' }] },
            { label: 'ev.xueshan_sect_event.opt_4', actions: [] },
          ],
        },
      ],
    },
  ],

  motian_cliff_event: [
    { type: 'dialogue', speaker: 'npc.npc_motian_stele.name', profile: 'stone_statue', text: 'ev.motian_cliff_event.line_2' },
  ],

  shendiao_cave_event: [
    {
      type: 'checkParty',
      companionId: 'yang_guo',
      onTrue: [
        {
          type: 'checkFlag',
          flag: 'yang_guo_cured',
          onFalse: [
            {
              type: 'checkItem',
              itemId: 'duanchang_herb',
              onTrue: [
                { type: 'removeItem', itemId: 'duanchang_herb', qty: 1 },
                { type: 'setFlag', flag: 'yang_guo_cured', value: true },
                { type: 'changeMorality', delta: 4 },
                { type: 'giveItem', itemId: 'tianwang_pill', qty: 1 },
                { type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.shendiao_cave_event.line_4' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'npc.npc_shendiao_stele.name', profile: 'stone_statue', text: 'ev.shendiao_cave_event.line_2' },
              ],
            },
          ],
          onTrue: [
            { type: 'dialogue', speaker: 'npc.npc_shendiao_stele.name', profile: 'stone_statue', text: 'ev.shendiao_cave_event.line_2' },
          ],
        },
      ],
      onFalse: [
        { type: 'dialogue', speaker: 'npc.npc_shendiao_stele.name', profile: 'stone_statue', text: 'ev.shendiao_cave_event.line_2' },
      ],
    },
  ],

  wuliang_cave_event: [
    { type: 'dialogue', speaker: 'npc.npc_wuliang_stele.name', profile: 'stone_statue', text: 'ev.wuliang_cave_event.line_2' },
  ],

  lingshe_island_event: [
    { type: 'dialogue', speaker: 'npc.npc_lingshe_stele.name', profile: 'stone_statue', text: 'ev.lingshe_island_event.line_2' },
  ]
} satisfies Record<string, EventStep<GameEventIds>[]>;
