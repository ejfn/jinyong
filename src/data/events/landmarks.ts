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
          label: 'ev.beichou_talk.opt_intel',
          dynamicBookIntel: true,
          actions: [{ type: 'buyBookIntel', speaker: 'char.beichou.name', profile: 'beichou' }],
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
        { type: 'dialogue', speaker: 'char.xueshan_guide.name', profile: 'xueshan_guide', text: 'ev.xueshan_sect_event.line_6' },
        {
          type: 'choice',
          options: [
            { label: 'ev.xueshan_sect_event.opt_7', actions: [{ type: 'startBattle', battleId: 'xueshan_monk_spar' }] },
            { label: 'ev.xueshan_sect_event.opt_4', actions: [] },
          ],
        },
      ],
      onTrue: [
        {
          type: 'checkFlag',
          flag: 'book_10_done',
          onFalse: [
            {
              type: 'checkFlag',
              flag: 'xueshan_spar_won',
              onTrue: [
                { type: 'dialogue', speaker: 'char.xueshan_guide.name', profile: 'xueshan_guide', text: 'ev.xueshan_sect_event.done' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'char.xueshan_guide.name', profile: 'xueshan_guide', text: 'ev.xueshan_sect_event.line_2' },
              ],
            },
            {
              type: 'choice',
              options: [
                { label: 'ev.xueshan_sect_event.opt_3', actions: [{ type: 'startBattle', battleId: 'xueshan_spar' }] },
                { label: 'ev.xueshan_sect_event.opt_4', actions: [] },
              ],
            },
          ],
          onTrue: [
            {
              type: 'checkFlag',
              flag: 'xueshan_spar_won',
              onTrue: [
                { type: 'dialogue', speaker: 'char.xueshan_guide.name', profile: 'xueshan_guide', text: 'ev.xueshan_sect_event.done' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'char.xueshan_guide.name', profile: 'xueshan_guide', text: 'ev.xueshan_sect_event.duo_intro' },
              ],
            },
            {
              type: 'choice',
              options: [
                { label: 'ev.xueshan_sect_event.opt_3', actions: [{ type: 'startBattle', battleId: 'xueshan_spar' }] },
                { label: 'ev.xueshan_sect_event.opt_duo', actions: [{ type: 'startBattle', battleId: 'xueshan_duo_trial' }] },
                { label: 'ev.xueshan_sect_event.opt_4', actions: [] },
              ],
            },
          ],
        },
      ],
    },
  ],

  motian_cliff_event: [
    { type: 'dialogue', speaker: 'npc.npc_motian_stele.name', profile: 'stone_statue', text: 'ev.motian_cliff_event.line_2' },
  ],

  shendiao_cave_event: [
    { type: 'dialogue', speaker: 'npc.npc_shendiao_stele.name', profile: 'stone_statue', text: 'ev.shendiao_cave_event.line_2' },
  ],

  wuliang_cave_event: [
    {
      type: 'checkFlag',
      flag: 'wuliang_statue_seen',
      onFalse: [
        { type: 'dialogue', speaker: 'npc.npc_wuliang_stele.name', profile: 'stone_statue', text: 'ev.wuliang_cave_event.statue_first' },
        { type: 'giveItem', itemId: 'manual_lingbo', qty: 1 },
        { type: 'setFlag', flag: 'wuliang_statue_seen', value: true },
      ],
      onTrue: [
        { type: 'dialogue', speaker: 'npc.npc_wuliang_stele.name', profile: 'stone_statue', text: 'ev.wuliang_cave_event.line_2' },
      ],
    },
  ],

  lingshe_island_event: [
    { type: 'dialogue', speaker: 'npc.npc_lingshe_stele.name', profile: 'stone_statue', text: 'ev.lingshe_island_event.line_2' },
    {
      type: 'checkFlag',
      flag: 'lingshe_done',
      onFalse: [
        { type: 'dialogue', speaker: 'npc.npc_lingshe_stele.name', profile: 'stone_statue', text: 'ev.lingshe_island_event.persian_clue' },
      ],
    },
  ]
} satisfies Record<string, EventStep<GameEventIds>[]>;
