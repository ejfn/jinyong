import type { Alignment, DirDef, SkillCategory, TileId } from '../types.ts';

export const TILE_W = 64;
export const TILE_H = 32;

export const OVERWORLD_SIZE = 120;
export const LEGACY_OVERWORLD_SIZE = 80;
export const CURRENT_SAVE_VERSION = 2;
export const BATTLE_GRID_SIZE = 16;

export const TILES = {
  GRASS: 0,
  ROAD: 1,
  FOREST: 2,
  MOUNTAIN: 3,
  SNOW: 4,
  DESERT: 5,
  WATER: 6,
  DEEP_WATER: 7,
  BRIDGE: 8,
  DOCK: 9,
  WOOD_FLOOR: 10,
  STONE_FLOOR: 11,
  WALL: 12,
  ROOF: 13,
  PILLAR: 14,
  CHEST: 15,
  BED: 16,
  PORTAL: 17,
  LANDMARK: 18,
  BAMBOO: 19,
  FLOWER: 20,
  ALTAR: 21,
  PEACH_TREE: 22,
} satisfies Record<string, TileId>;

export const WALKABLE_LAND: Set<TileId> = new Set([
  TILES.GRASS,
  TILES.ROAD,
  TILES.FOREST,
  TILES.SNOW,
  TILES.DESERT,
  TILES.BRIDGE,
  TILES.DOCK,
  TILES.WOOD_FLOOR,
  TILES.STONE_FLOOR,
  TILES.PORTAL,
  TILES.LANDMARK,
  TILES.BAMBOO,
  TILES.FLOWER,
  TILES.ALTAR,
  TILES.PEACH_TREE,
]);

export const WALKABLE_WATER: Set<TileId> = new Set([
  TILES.WATER,
  TILES.DEEP_WATER,
  TILES.DOCK,
  TILES.BRIDGE,
]);

export const DIRS: DirDef[] = [
  { name: 'n', dx: 0, dy: -1 },
  { name: 's', dx: 0, dy: 1 },
  { name: 'w', dx: -1, dy: 0 },
  { name: 'e', dx: 1, dy: 0 },
];

export const SKILL_CATEGORIES: Record<SkillCategory, { id: SkillCategory; label: string }> = {
  fist: { id: 'fist', label: 'cat.fist.label' },
  sword: { id: 'sword', label: 'cat.sword.label' },
  blade: { id: 'blade', label: 'cat.blade.label' },
  special: { id: 'special', label: 'cat.special.label' },
  medical: { id: 'medical', label: 'cat.medical.label' },
  poison: { id: 'poison', label: 'cat.poison.label' },
};

export const ALIGNMENTS: Record<Alignment, { id: Alignment; label: string }> = {
  neutral: { id: 'neutral', label: 'align.neutral.label' },
  yin: { id: 'yin', label: 'align.yin.label' },
  yang: { id: 'yang', label: 'align.yang.label' },
};

export const SAVE_KEY_PREFIX = 'jinyong_save_slot_';
export const SAVE_SLOTS = 4; // 0 = autosave, 1..3 = manual

export const MAX_PARTY_SIZE = 6;
export const MAX_LEVEL = 30;
export const MAX_SKILL_LEVEL = 10;
export const TOTAL_BOOKS = 14;
export const ZUOYOU_HUBO_MAX_APTITUDE = 45;
