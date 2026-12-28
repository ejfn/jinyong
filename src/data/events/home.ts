import type { EventStep } from '../../types.ts';
import type { GameEventIds } from './ids.ts';
export const HOME_EVENTS = {
  // === 起始居所 ===
  home_rest_event: [
    { type: 'dialogue', speaker: 'npc.npc_home_altar.name', profile: 'stone_statue', text: 'ev.home_rest_event.line_2' },
    {
      type: 'choice',
      options: [
        {
          label: 'ev.home_rest_event.opt_3',
          actions: [
            { type: 'healParty' },
            { type: 'dialogue', speaker: 'char.xiao_xiami.name', text: 'ev.home_rest_event.line_5' },
          ],
        },
        { label: 'ev.home_rest_event.opt_6', actions: [] },
      ],
    },
  ]
} satisfies Record<string, EventStep<GameEventIds>[]>;
