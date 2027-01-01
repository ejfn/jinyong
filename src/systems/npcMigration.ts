import type { Coord, NpcDef } from '../types.ts';
import type { FlagId } from '../data/flags.ts';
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
  flagTrue?: FlagId;
  flagFalse?: FlagId;
  flagsAllTrue?: readonly FlagId[];
  flagsAnyFalse?: readonly FlagId[];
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
  name?: string;
  enemyProfile?: string;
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
  region: string | null;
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
    npcId: 'npc_huang_yaoshi',
    name: 'char.huang_yaoshi.name',
    homeSceneId: 'taohua_island',
    stages: [
      {
        when: { flagsAnyFalse: ['book_05_done', 'zhou_botong_spar_won'] },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: 'mig.npc_huang_yaoshi.0',
      },
    ],
  },
  {
    npcId: 'npc_zhou_botong',
    name: 'char.zhou_botong.name',
    homeSceneId: 'taohua_island',
    stages: [
      {
        when: { flagsAllTrue: ['book_05_done', 'zhou_botong_spar_won'] },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: 'mig.npc_zhou_botong.0',
      },
    ],
  },
  {
    npcId: 'npc_yang_guo',
    name: 'char.yang_guo.name',
    homeSceneId: 'shendiao_cave',
    stages: [
      {
        when: { flagsAllTrue: ['book_10_done', 'yang_guo_cured'] },
        sceneId: 'jueqing_valley',
        x: 6,
        y: 5,
        eventId: 'recruit_yang_guo',
        whereaboutsNote: 'mig.npc_yang_guo.0',
      },
      {
        when: { flagsAllTrue: ['book_10_done', 'recruited_yang_guo'] },
        sceneId: 'jueqing_valley',
        x: 6,
        y: 5,
        eventId: 'recruit_yang_guo',
        whereaboutsNote: 'mig.npc_yang_guo.0',
      },
    ],
  },
  {
    npcId: 'npc_duan_yu',
    name: 'char.duan_yu.name',
    homeSceneId: 'yuelai_inn',
    stages: [
      {
        when: { flagTrue: 'book_04_done' },
        sceneId: 'wuliang_cave',
        x: 5,
        y: 6,
        eventId: 'recruit_duan_yu',
        whereaboutsNote: 'mig.npc_duan_yu.0',
      },
    ],
  },
  {
    npcId: 'npc_xuzhu',
    name: 'char.xu_zhu.name',
    homeSceneId: 'shaolin_temple',
    stages: [
      {
        when: { flagTrue: 'leigu_done' },
        sceneId: 'leigu_mountain',
        x: 5,
        y: 6,
        eventId: 'recruit_xuzhu',
        whereaboutsNote: 'mig.npc_xuzhu.0',
      },
    ],
  },
  {
    npcId: 'npc_linghu',
    name: 'char.linghu_chong.name',
    homeSceneId: 'siguo_cliff',
    stages: [
      {
        when: { flagTrue: 'book_08_done' },
        sceneId: 'huashan_sect',
        x: 5,
        y: 6,
        eventId: 'recruit_linghu',
        whereaboutsNote: 'mig.npc_linghu.0',
      },
    ],
  },
  {
    npcId: 'npc_hong_qigong',
    name: 'char.hong_qigong.name',
    homeSceneId: 'heluo_inn',
    stages: [
      {
        when: { flagTrue: 'hong_qigong_trial_won' },
        sceneId: 'yuelai_inn',
        x: 12,
        y: 9,
        eventId: 'hong_qigong_trial',
        whereaboutsNote: 'mig.npc_hong_qigong.0',
      },
    ],
  },
  {
    npcId: 'npc_tian_guinong',
    name: 'char.tian_guinong.name',
    homeSceneId: 'chuangwang_cave',
    stages: [
      {
        when: { flagTrue: 'book_02_done' },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: 'mig.npc_tian_guinong.0',
      },
    ],
  },
  {
    npcId: 'npc_xuedao',
    name: 'char.xuedao_laozu.name',
    homeSceneId: 'tangshi_cave',
    stages: [
      {
        when: { flagTrue: 'book_03_done' },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: 'mig.npc_xuedao.0',
      },
    ],
  },
  {
    npcId: 'npc_hong_antong',
    name: 'char.hong_antong.name',
    homeSceneId: 'shenlong_island',
    stages: [
      {
        when: { flagTrue: 'book_07_done' },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: 'mig.npc_hong_antong.0',
      },
    ],
  },
  {
    npcId: 'npc_dongfang',
    name: 'char.dongfang_bubai.name',
    homeSceneId: 'heimu_cliff',
    stages: [
      {
        when: { flagTrue: 'book_08_done' },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: 'mig.npc_dongfang.0',
      },
    ],
  },
  {
    npcId: 'npc_zhang_wuji',
    name: 'char.zhang_wuji.name',
    homeSceneId: 'wudang_mountain',
    stages: [
      {
        when: { flagTrue: 'binghuo_reunion_done' },
        sceneId: 'bright_peak',
        x: 6,
        y: 6,
        whereaboutsNote: 'mig.npc_zhang_wuji.0',
      },
    ],
  },
  {
    npcId: 'npc_cheng_kun',
    name: 'char.cheng_kun.name',
    homeSceneId: 'bright_peak',
    stages: [
      {
        when: { flagTrue: 'book_12_done' },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: 'mig.npc_cheng_kun.0',
      },
    ],
  },
  {
    npcId: 'npc_jinhua_popo',
    name: 'char.jinhua_popo.name',
    homeSceneId: 'lingshe_island',
    stages: [
      {
        when: { flagTrue: 'lingshe_done' },
        sceneId: 'lingshe_island',
        x: 6,
        y: 6,
        name: 'char.daiqisi.name',
        enemyProfile: 'daiqisi',
        whereaboutsNote: 'mig.npc_jinhua_popo.0',
      },
    ],
  },
  // Mixed visibility for sparring NPCs: reclusive masters & novice sparrer appear/retire dynamically
  {
    npcId: 'npc_heluo_sparrer',
    name: 'npc.npc_heluo_sparrer.name',
    homeSceneId: 'heluo_inn',
    stages: [
      {
        when: { sparringGate: { gateId: 'sparring_heluo', verdict: 'too_strong' } },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: 'mig.npc_heluo_sparrer.0',
      },
    ],
  },
  {
    npcId: 'npc_saodi_monk',
    name: 'char.saodi_monk.name',
    homeSceneId: 'shaolin_temple',
    stages: [
      {
        when: { sparringGate: { gateId: 'saodi_spar', verdict: 'too_weak' } },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: 'mig.npc_saodi_monk.0',
      },
    ],
  },
  {
    npcId: 'npc_feng_qingyang',
    name: 'char.feng_qingyang.name',
    homeSceneId: 'siguo_cliff',
    stages: [
      {
        when: { sparringGate: { gateId: 'feng_qingyang_spar', verdict: 'too_weak' } },
        sceneId: null,
        x: 0,
        y: 0,
        whereaboutsNote: 'mig.npc_feng_qingyang.0',
      },
    ],
  },
];

function matchesCondition(when: NpcMigrationCondition, state: NpcQueryState): boolean {
  const flags = state.flags || {};
  if (when.flagTrue && !flags[when.flagTrue]) return false;
  if (when.flagFalse && flags[when.flagFalse]) return false;
  if (when.flagsAllTrue && !when.flagsAllTrue.every((f) => Boolean(flags[f]))) return false;
  if (when.flagsAnyFalse && !when.flagsAnyFalse.some((f) => !flags[f])) return false;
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

function getSceneRegion(sceneId: string): string | null {
  for (const loc of Object.values(LOCATION_MAP)) {
    if (loc.sceneId === sceneId) return loc.region;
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
        ...(stage.name ? { name: stage.name } : {}),
        ...(stage.enemyProfile ? { enemyProfile: stage.enemyProfile } : {}),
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
      sceneName: 'ui.in_party',
      region: null,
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
      name: stage.name || base.npc.name,
      sceneId: stage.sceneId,
      sceneName: stage.sceneId ? getSceneDisplayName(stage.sceneId) : 'ui.whereabouts_unknown',
      region: stage.sceneId ? getSceneRegion(stage.sceneId) : null,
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
    region: getSceneRegion(base.sceneId),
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

const MAJOR_ROAMING_MASTER_IDS: readonly string[] = [
  'npc_hong_qigong',
  'npc_zhou_botong',
  'npc_huang_yaoshi',
  'npc_saodi_monk',
  'npc_feng_qingyang',
];

/**
 * 汇总当前所有未入队可招募同伴与在场重要前辈的实时去向。
 * 已迁徙角色优先排在前面，并附带迁徙说明。
 */
export function getAllCharacterWhereabouts(state: NpcQueryState): NpcLocationInfo[] {
  const list = getMigratedWhereaboutsSummary(state);
  const seen = new Set(list.map((info) => info.npcId));

  const candidateIds: string[] = [];
  for (const scene of Object.values(SCENES)) {
    for (const npc of scene.npcs || []) {
      if (npc.companionId) {
        candidateIds.push(npc.id);
      }
    }
  }
  candidateIds.push(...MAJOR_ROAMING_MASTER_IDS);

  for (const npcId of candidateIds) {
    if (seen.has(npcId)) continue;
    const info = getNpcCurrentLocation(npcId, state);
    if (info && !info.inParty && info.sceneId !== null) {
      list.push(info);
      seen.add(npcId);
    }
  }
  return list;
}
