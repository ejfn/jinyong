import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activeOverlay,
  canOpenMenu,
  canToggleAudio,
  canWorldInteract,
  canWorldWalk,
  type SessionSnapshot,
} from '../src/core/session.ts';

function snap(partial: Partial<SessionSnapshot> = {}): SessionSnapshot {
  return {
    screen: 'playing',
    hasGame: true,
    transitioning: false,
    battle: false,
    dialogue: false,
    guide: false,
    menu: false,
    ...partial,
  };
}

test('overlay priority is screen, transition, battle, dialogue, guide, then menu', () => {
  assert.equal(activeOverlay(snap()), 'none');
  assert.equal(activeOverlay(snap({ menu: true })), 'menu');
  assert.equal(activeOverlay(snap({ guide: true, menu: true })), 'guide');
  assert.equal(activeOverlay(snap({ dialogue: true, guide: true, menu: true })), 'dialogue');
  assert.equal(activeOverlay(snap({ battle: true, dialogue: true })), 'battle');
  assert.equal(activeOverlay(snap({ transitioning: true, battle: true })), 'transition');
  assert.equal(activeOverlay(snap({ screen: 'ending', battle: true })), 'ending');
  assert.equal(activeOverlay(snap({ screen: 'title' })), 'title');
  assert.equal(activeOverlay(snap({ screen: 'create' })), 'create');
});

test('world movement and interact share the same gate', () => {
  const blocked = [
    snap({ hasGame: false }),
    snap({ battle: true }),
    snap({ dialogue: true }),
    snap({ menu: true }),
    snap({ transitioning: true }),
    snap({ screen: 'ending' }),
    snap({ screen: 'title', hasGame: false }),
    snap({ screen: 'create', hasGame: false }),
  ];
  for (const s of blocked) {
    assert.equal(canWorldWalk(s), false);
    assert.equal(canWorldInteract(s), false);
  }
  const playing = snap({ guide: true });
  assert.equal(canWorldWalk(playing), true);
  assert.equal(canWorldInteract(playing), true);
});

test('menu and audio stay available over guide and menu, not over dialogue, battle, or screens', () => {
  assert.equal(canOpenMenu(snap()), true);
  assert.equal(canOpenMenu(snap({ menu: true, guide: true })), true);
  assert.equal(canOpenMenu(snap({ dialogue: true })), false);
  assert.equal(canOpenMenu(snap({ battle: true })), false);
  assert.equal(canOpenMenu(snap({ hasGame: false })), false);
  assert.equal(canOpenMenu(snap({ screen: 'ending' })), false);

  assert.equal(canToggleAudio(snap({ menu: true })), true);
  assert.equal(canToggleAudio(snap({ guide: true })), true);
  assert.equal(canToggleAudio(snap({ dialogue: true })), false);
  assert.equal(canToggleAudio(snap({ battle: true })), false);
  assert.equal(canToggleAudio(snap({ screen: 'ending' })), false);
  assert.equal(canToggleAudio(snap({ screen: 'title', hasGame: false })), false);
});
