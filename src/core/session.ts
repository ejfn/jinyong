/**
 * Overlay priority, highest first:
 * ending / title / create (screens) → transition → battle → dialogue → guide → menu → world.
 *
 * Click handling still cancels dialogue before battle, matching the current input loop.
 * New hotkeys should consult these predicates instead of re-checking flags inline.
 */
export type AppScreen = 'title' | 'create' | 'playing' | 'ending';
export type Overlay = 'none' | 'guide' | 'transition' | 'dialogue' | 'menu' | 'battle';

export type SessionSnapshot = {
  screen: AppScreen;
  hasGame: boolean;
  transitioning: boolean;
  battle: boolean;
  dialogue: boolean;
  guide: boolean;
  menu: boolean;
};

export function activeOverlay(s: SessionSnapshot): Overlay {
  if (s.screen === 'ending' || s.screen === 'title' || s.screen === 'create') return 'none';
  if (s.transitioning) return 'transition';
  if (s.battle) return 'battle';
  if (s.dialogue) return 'dialogue';
  if (s.guide) return 'guide';
  if (s.menu) return 'menu';
  return 'none';
}

export function canWorldWalk(s: SessionSnapshot): boolean {
  return s.hasGame && !s.battle && !s.dialogue && !s.menu && !s.transitioning;
}

export function canWorldInteract(s: SessionSnapshot): boolean {
  return canWorldWalk(s);
}

/** Menu hotkeys and Esc-to-open. Dialogue and battle consume input first. */
export function canOpenMenu(s: SessionSnapshot): boolean {
  return s.hasGame && !s.battle && !s.dialogue;
}

/** Audio toggle is blocked by dialogue and battle, and stays available over the menu and guide. */
export function canToggleAudio(s: SessionSnapshot): boolean {
  return s.hasGame && !s.battle && !s.dialogue;
}
