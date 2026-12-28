import type { EventStep } from '../../types.ts';
import type { GameEventIds } from './ids.ts';
import { BALANCE } from '../../config/balance.ts';

export const SUMMIT_EVENTS = {
  // === 华山论剑 & 圣堂 ===
  sacred_hall_event: [
    {
      type: 'checkBooks',
      count: 14,
      onFalse: [
        { type: 'dialogue', speaker: 'char.stone_statue.name', profile: 'stone_statue', text: 'ev.sacred_hall_event.line_14' },
      ],
      onTrue: [
        {
          type: 'checkItem',
          itemId: 'hero_invite',
          onFalse: [
            { type: 'dialogue', speaker: 'char.stone_statue.name', profile: 'stone_statue', text: 'ev.sacred_hall_event.need_invite' },
          ],
          onTrue: [
            {
              type: 'checkMorality',
              op: 'gte',
              value: BALANCE.morality.righteousThreshold,
              onTrue: [
                {
                  type: 'announceSummit',
                  battleId: 'huashan_summit_righteous',
                  speaker: 'char.stone_statue.name',
                  profile: 'stone_statue',
                  textTemplate: 'ev.sacred_hall_event.summit_2',
                },
                {
                  type: 'choice',
                  options: [
                    { label: 'ev.sacred_hall_event.opt_3', actions: [{ type: 'startBattle', battleId: 'huashan_summit_righteous' }] },
                    { label: 'ev.sacred_hall_event.opt_4', actions: [] },
                  ],
                },
              ],
              onFalse: [
                {
                  type: 'checkMorality',
                  op: 'lt',
                  value: BALANCE.morality.evilThreshold,
                  onTrue: [
                    {
                      type: 'announceSummit',
                      battleId: 'huashan_summit_evil',
                      speaker: 'char.stone_statue.name',
                      profile: 'stone_statue',
                      textTemplate: 'ev.sacred_hall_event.summit_6',
                    },
                    {
                      type: 'choice',
                      options: [
                        { label: 'ev.sacred_hall_event.opt_7', actions: [{ type: 'startBattle', battleId: 'huashan_summit_evil' }] },
                        { label: 'ev.sacred_hall_event.opt_4', actions: [] },
                      ],
                    },
                  ],
                  onFalse: [
                    {
                      type: 'announceSummit',
                      battleId: 'huashan_summit_battle',
                      speaker: 'char.stone_statue.name',
                      profile: 'stone_statue',
                      textTemplate: 'ev.sacred_hall_event.summit_10',
                    },
                    {
                      type: 'choice',
                      options: [
                        { label: 'ev.sacred_hall_event.opt_11', actions: [{ type: 'startBattle', battleId: 'huashan_summit_battle' }] },
                        { label: 'ev.sacred_hall_event.opt_4', actions: [] },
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
  ]
} satisfies Record<string, EventStep<GameEventIds>[]>;
