import type { Coord, NpcDef } from '../types.ts';
import {
  evaluateSparringGate,
  type SparringGateId,
  type SparringGateVerdict,
} from '../config/balance.ts';
import { SCENES } from '../data/scenes.ts';
import { LOCATION_MAP } from '../data/overworld.ts';

export type NpcQueryState = {
  party: readonly { id: string; level?: number }[];
  flags?: Record<string, boolean>;
  collectedBooks?: readonly string[];
  roster?: Record<string, unknown>;
};

export type NpcMigrationCondition = {
  flagTrue?: string;
  flagFalse?: string;
  minBooks?: number;
  inRoster?: string;
  sparringGate?: {
    gateId: SparringGateId;
    verdict: SparringGateVerdict;
  };
};

export type NpcMigrationStage = {
  when: NpcMigrationCondition;
  /** Target scene ID, or `null` if the NPC is temporarily absent from the map. */
  sceneId: string | null;
  x: number;
  y: number;
  eventId?: string;
  whereaboutsNote: string;
};

export type NpcMigrationRule = {
  npcId: string;
  name: string;
  homeSceneId: string;
  stages: NpcMigrationStage[];
};

export type NpcLocationInfo = {
  npcId: string;
  name: string;
  sceneId: string | null;
  sceneName: string;
  coord: Coord | null;
  inParty: boolean;
  migrated: boolean;
  whereaboutsNote: string | null;
};

/**
 * 声明式 NPC 动态迁徙规则（零 DOM 依赖）。
 * - 规则按 stages 顺序匹配，返回第一个命中的阶段；
 * - 旧存档缺少对应 flag 时自动回退至 NPC 原始场景与坐标，确保剧情触发不丢失。
 */
export const NPC_MIGRATION_RULES: readonly NpcMigrationRule[] = [
  {
    npcId: 'npc_yang_guo',
    name: '杨过',
    homeSceneId: 'jueqing_valley',
    stages: [
      {
        when: { flagTrue: 'book_10_done' },
        sceneId: 'shendiao_cave',
        x: 6,
        y: 6,
        eventId: 'book_10_event',
        whereaboutsNote: '绝情谷事了后已携重剑赴西南「神雕剑冢」凭吊独孤前辈，仍可前往相邀。',
      },
    ],
  },
  {
    npcId: 'npc_duan_yu',
    name: '段誉',
    homeSceneId: 'yuelai_inn',
    stages: [
      {
        when: { flagTrue: 'book_04_done' },
        sceneId: 'wuliang_cave',
        x: 5,
        y: 6,
        eventId: 'recruit_duan_yu',
        whereaboutsNote: '燕子坞风波平息后已赴西南「无量山洞」重访玉像，仍可前往相邀。',
      },
    ],
  },
  {
    npcId: 'npc_xuzhu',
    name: '虚竹',
    homeSceneId: 'shaolin_temple',
    stages: [
      {
        when: { flagTrue: 'leigu_done' },
        sceneId: 'leigu_mountain',
        x: 5,
        y: 6,
        eventId: 'recruit_xuzhu',
        whereaboutsNote: '破珍珑棋局后已移居「擂鼓山」继承逍遥派，仍可前往相邀。',
      },
    ],
  },
  {
    npcId: 'npc_linghu',
    name: '令狐冲',
    homeSceneId: 'siguo_cliff',
    stages: [
      {
        when: { flagTrue: 'book_08_done' },
        sceneId: 'huashan_sect',
        x: 5,
        y: 6,
        eventId: 'recruit_linghu',
        whereaboutsNote: '黑木崖大战后已返「华山派」饮酒论剑，仍可前往相邀。',
      },
    ],
  },
  {
    npcId: 'npc_hong_qigong',
    name: '洪七公',
    homeSceneId: 'heluo_inn',
    stages: [
      {
        when: { flagTrue: 'hong_qigong_trial_won' },
        sceneId: 'yuelai_inn',
        x: 12,
        y: 9,
        eventId: 'hong_qigong_trial',
        whereaboutsNote: '在河洛客栈指点完后辈，已闻香移步「悦来客栈」大快朵颐，仍可前往切磋。',
      },
    ],
  },
  {
    npcId: 'npc_tian_guinong',
    name: '田归农',
    homeSceneId: 'chuangwang_cave',
    stages: [
      {
        when: { flagTrue: 'book_02_done' },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: '已败于闯王宝藏，遁走无踪。',
      },
    ],
  },
  {
    npcId: 'npc_xuedao',
    name: '血刀老祖',
    homeSceneId: 'tangshi_cave',
    stages: [
      {
        when: { flagTrue: 'book_03_done' },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: '已败于唐诗山洞，销声匿迹。',
      },
    ],
  },
  {
    npcId: 'npc_hong_antong',
    name: '洪安通',
    homeSceneId: 'shenlong_island',
    stages: [
      {
        when: { flagTrue: 'book_07_done' },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: '已败于神龙岛，不知所踪。',
      },
    ],
  },
  {
    npcId: 'npc_dongfang',
    name: '东方不败',
    homeSceneId: 'heimu_cliff',
    stages: [
      {
        when: { flagTrue: 'book_08_done' },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: '已败于黑木崖，从此退隐江湖。',
      },
    ],
  },
  {
    npcId: 'npc_cheng_kun',
    name: '成昆',
    homeSceneId: 'bright_peak',
    stages: [
      {
        when: { flagTrue: 'book_12_done' },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: '阴谋败露后逃离光明顶，下落不明。',
      },
    ],
  },
  // Mixed visibility for sparring NPCs: reclusive masters & novice sparrer appear/retire dynamically
  {
    npcId: 'npc_heluo_sparrer',
    name: '切磋豪客',
    homeSceneId: 'heluo_inn',
    stages: [
      {
        when: { sparringGate: { gateId: 'sparring_heluo', verdict: 'too_strong' } },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: '见少侠声名鹊起，已功成离去不再摆新手擂台。',
      },
    ],
  },
  {
    npcId: 'npc_saodi_monk',
    name: '扫地僧',
    homeSceneId: 'shaolin_temple',
    stages: [
      {
        when: { sparringGate: { gateId: 'saodi_spar', verdict: 'too_weak' } },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: '深居藏经阁参禅未现，待根基深厚或虚竹同行方可得见。',
      },
    ],
  },
  {
    npcId: 'npc_feng_qingyang',
    name: '风清扬',
    homeSceneId: 'siguo_cliff',
    stages: [
      {
        when: { sparringGate: { gateId: 'feng_qingyang_spar', verdict: 'too_weak' } },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: '隐居思过崖深处不见外客，待火候成熟或令狐冲引荐方可相见。',
      },
    ],
  },
];

function matchesCondition(when: NpcMigrationCondition, state: NpcQueryState): boolean {
  const flags = state.flags || {};
  if (when.flagTrue && !flags[when.flagTrue]) return false;
  if (when.flagFalse && flags[when.flagFalse]) return false;
  if (when.minBooks !== undefined && (state.collectedBooks || []).length < when.minBooks) return false;
  if (when.inRoster && !(state.roster && when.inRoster in state.roster)) return false;
  if (when.sparringGate && evaluateSparringGate(state, when.sparringGate.gateId) !== when.sparringGate.verdict) {
    return false;
  }
  return true;
}

function findActiveStage(rule: NpcMigrationRule, state: NpcQueryState): NpcMigrationStage | null {
  for (const stage of rule.stages) {
    if (matchesCondition(stage.when, state)) return stage;
  }
  return null;
}

function findBaseNpc(npcId: string): { sceneId: string; npc: NpcDef } | null {
  for (const sc of Object.values(SCENES)) {
    const found = (sc.npcs || []).find((n) => n.id === npcId);
    if (found) return { sceneId: sc.id, npc: found };
  }
  return null;
}

function getSceneDisplayName(sceneId: string): string {
  const scene = SCENES[sceneId];
  if (scene) return scene.name;
  for (const loc of Object.values(LOCATION_MAP)) {
    if (loc.sceneId === sceneId) return loc.name;
  }
  return sceneId;
}

function getSceneWorldCoord(sceneId: string): Coord | null {
  for (const loc of Object.values(LOCATION_MAP)) {
    if (loc.sceneId === sceneId) return { x: loc.x, y: loc.y };
  }
  return null;
}

/**
 * 解析指定场景当前实际现身的 NPC 列表（已过滤入队同伴、应用动态迁徙规则）。
 */
export function getSceneNpcs(sceneId: string, state: NpcQueryState): NpcDef[] {
  const scene = SCENES[sceneId];
  if (!scene) return [];

  const inPartyIds = new Set((state.party || []).map((m) => m.id));
  const migratedAway = new Set<string>();
  const migratedIn: NpcDef[] = [];

  for (const rule of NPC_MIGRATION_RULES) {
    const stage = findActiveStage(rule, state);
    if (!stage) continue;

    if (rule.homeSceneId === sceneId && stage.sceneId !== sceneId) {
      migratedAway.add(rule.npcId);
    }

    if (stage.sceneId === sceneId) {
      const base = SCENES[rule.homeSceneId]?.npcs?.find((n) => n.id === rule.npcId);
      if (!base) continue;
      if (base.companionId && inPartyIds.has(base.companionId)) continue;
      migratedIn.push({
        ...base,
        x: stage.x,
        y: stage.y,
        eventId: stage.eventId || base.eventId,
      });
    }
  }

  const baseNpcs = (scene.npcs || []).filter((npc) => {
    if (migratedAway.has(npc.id)) return false;
    if (npc.companionId && inPartyIds.has(npc.companionId)) return false;
    return true;
  });

  // Avoid duplicates if a migration rule repositions an NPC within its own home scene
  const presentIds = new Set(migratedIn.map((n) => n.id));
  return [...baseNpcs.filter((n) => !presentIds.has(n.id)), ...migratedIn];
}

/**
 * 查询某位 NPC 当前所在场景、大地图坐标与迁徙说明（供南贤/北丑/天书图鉴统一调用）。
 */
export function getNpcCurrentLocation(npcId: string, state: NpcQueryState): NpcLocationInfo | null {
  const base = findBaseNpc(npcId);
  if (!base) return null;

  const inParty = Boolean(base.npc.companionId && (state.party || []).some((m) => m.id === base.npc.companionId));
  if (inParty) {
    return {
      npcId,
      name: base.npc.name,
      sceneId: null,
      sceneName: '同行队伍',
      coord: null,
      inParty: true,
      migrated: false,
      whereaboutsNote: null,
    };
  }

  const rule = NPC_MIGRATION_RULES.find((r) => r.npcId === npcId);
  const stage = rule ? findActiveStage(rule, state) : null;
  if (stage) {
    return {
      npcId,
      name: base.npc.name,
      sceneId: stage.sceneId,
      sceneName: stage.sceneId ? getSceneDisplayName(stage.sceneId) : '行踪未明',
      coord: stage.sceneId ? getSceneWorldCoord(stage.sceneId) : null,
      inParty: false,
      migrated: true,
      whereaboutsNote: stage.whereaboutsNote,
    };
  }

  return {
    npcId,
    name: base.npc.name,
    sceneId: base.sceneId,
    sceneName: getSceneDisplayName(base.sceneId),
    coord: getSceneWorldCoord(base.sceneId),
    inParty: false,
    migrated: false,
    whereaboutsNote: null,
  };
}

/**
 * 汇总当前所有已迁徙且尚未入队的关键人物去向。
 */
export function getMigratedWhereaboutsSummary(state: NpcQueryState): NpcLocationInfo[] {
  const list: NpcLocationInfo[] = [];
  for (const rule of NPC_MIGRATION_RULES) {
    const info = getNpcCurrentLocation(rule.npcId, state);
    if (info && info.migrated && !info.inParty && info.sceneId !== null) {
      list.push(info);
    }
  }
  return list;
}
