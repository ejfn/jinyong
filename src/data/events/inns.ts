import type { EventStep } from '../../types.ts';
import type { GameEventIds } from './ids.ts';
export const INN_EVENTS = {
  // === 客栈 ===
  inn_rest_heluo: [
    { type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_heluo.line_2' },
    {
      type: 'choice',
      options: [
        {
          label: 'ev.inn_rest_heluo.opt_3',
          actions: [
            { type: 'spendSilver', amount: 20, onSuccess: [{ type: 'healParty' }, { type: 'toast', text: 'ev.inn_rest_heluo.toast_4' }], onFail: [{ type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_heluo.line_6' }] },
          ],
        },
        {
          label: 'ev.inn_rest_heluo.opt_7',
          actions: [
            {
              type: 'spendSilver',
              amount: 40,
              onSuccess: [
                { type: 'changeMorality', delta: 2 },
                { type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_heluo.line_9' },
              ],
              onFail: [
                { type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_heluo.line_11' },
              ],
            },
          ],
        },
        {
          label: 'ev.inn_rest_heluo.opt_12',
          actions: [
            { type: 'changeMorality', delta: -8 },
            { type: 'healParty' },
            { type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_heluo.line_14' },
            { type: 'toast', text: 'ev.inn_rest_heluo.toast_15' },
          ],
        },
        {
          label: 'ev.inn_rest_heluo.opt_16',
          actions: [{ type: 'showRumor', speaker: 'char.innkeeper.name', profile: 'innkeeper' }],
        },
        { label: 'ev.inn_rest_heluo.opt_18', actions: [] },
      ],
    },
  ],

  inn_rest_yuelai: [
    { type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_yuelai.line_2' },
    {
      type: 'choice',
      options: [
        {
          label: 'ev.inn_rest_yuelai.opt_3',
          actions: [
            { type: 'spendSilver', amount: 20, onSuccess: [{ type: 'healParty' }, { type: 'toast', text: 'ev.inn_rest_yuelai.toast_4' }], onFail: [{ type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_yuelai.line_6' }] },
          ],
        },
        {
          label: 'ev.inn_rest_heluo.opt_12',
          actions: [
            { type: 'changeMorality', delta: -8 },
            { type: 'healParty' },
            { type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_heluo.line_14' },
            { type: 'toast', text: 'ev.inn_rest_heluo.toast_15' },
          ],
        },
        {
          label: 'ev.inn_rest_heluo.opt_16',
          actions: [{ type: 'showRumor', speaker: 'char.innkeeper.name', profile: 'innkeeper' }],
        },
        { label: 'ev.inn_rest_yuelai.opt_13', actions: [] },
      ],
    },
  ],

  sparring_heluo: [
    {
      type: 'checkSparringGate',
      gateId: 'sparring_heluo',
      onTooStrong: [
        {
          type: 'dialogue',
          speaker: 'char.inn_sparrer.name',
          profile: 'inn_sparrer',
          text: 'ev.sparring_heluo.line_6',
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: 'char.inn_sparrer.name', profile: 'inn_sparrer', text: 'ev.sparring_heluo.line_2' },
        {
          type: 'choice',
          options: [
            { label: 'ev.sparring_heluo.opt_3', actions: [{ type: 'startBattle', battleId: 'sparring_heluo' }] },
            { label: 'ev.sparring_heluo.opt_4', actions: [] },
          ],
        },
      ],
    },
  ]
} satisfies Record<string, EventStep<GameEventIds>[]>;
