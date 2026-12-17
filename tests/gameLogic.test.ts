import { describe, expect, it } from 'vitest';
import {
  createGame, FIXED_STEP, LEVELS, updateGame, WORLD_WIDTH,
  type GameState, type InputState,
} from '../src/gameLogic';

const idle: InputState = { moveX: 0, moveY: 0, attack: false };
const attack: InputState = { ...idle, attack: true };

function advance(state: GameState, input: InputState, seconds: number): void {
  for (let elapsed = 0; elapsed < seconds; elapsed += FIXED_STEP) {
    updateGame(state, input, FIXED_STEP);
  }
}

function clearWave(state: GameState): void {
  for (const enemy of state.enemies) enemy.hp = 0;
  advance(state, idle, 1.7);
}

describe('stage combat', () => {
  it('starts with the first enemy wave', () => {
    const state = createGame();
    expect(state.level).toBe(0);
    expect(state.wave).toBe(0);
    expect(state.enemies.map((enemy) => enemy.kind)).toEqual(LEVELS[0].waves[0].enemies);
    expect(state.player.hp).toBe(100);
  });

  it('doubles the playable street and enforces the new right boundary', () => {
    const state = createGame();
    expect(WORLD_WIDTH).toBe(5120);
    state.player.x = WORLD_WIDTH - 60;
    advance(state, { ...idle, moveX: 1 }, 0.2);
    expect(state.player.x).toBe(WORLD_WIDTH - 45);
  });

  it('damages a nearby enemy only once per attack', () => {
    const state = createGame();
    const enemy = state.enemies[0];
    enemy.x = state.player.x + 75;
    enemy.y = state.player.y;
    updateGame(state, attack, FIXED_STEP);
    advance(state, idle, 0.12);
    expect(enemy.hp).toBe(enemy.maxHp - 20);
    advance(state, idle, 0.15);
    expect(enemy.hp).toBe(enemy.maxHp - 20);
    advance(state, attack, 0.2);
    expect(enemy.hp).toBe(enemy.maxHp - 40);
  });

  it('does not hit an enemy behind the player', () => {
    const state = createGame();
    const enemy = state.enemies[0];
    enemy.x = state.player.x - 70;
    enemy.y = state.player.y;
    advance(state, attack, 0.1);
    expect(enemy.hp).toBe(enemy.maxHp);
  });

  it('spaces later encounters across the doubled street and waits for the player', () => {
    const state = createGame();
    clearWave(state);
    clearWave(state);
    expect(state.wave).toBe(2);
    expect(state.enemies[0].x).toBeGreaterThan(2560);
    const x = state.enemies[0].x;
    advance(state, idle, 0.5);
    expect(state.enemies[0].x).toBe(x);
  });

  it('advances through every wave in a level', () => {
    const state = createGame();
    for (let wave = 0; wave < LEVELS[0].waves.length - 1; wave += 1) {
      clearWave(state);
      expect(state.wave).toBe(wave + 1);
    }
    expect(state.enemies.map((enemy) => enemy.kind)).toEqual(LEVELS[0].waves[3].enemies);
    expect(state.status).toBe('playing');
  });

  it('advances to the next level, restores health, and preserves score', () => {
    const state = createGame();
    state.wave = LEVELS[0].waves.length - 1;
    state.player.hp = 25;
    state.player.x = 3000;
    state.score = 500;
    clearWave(state);
    expect(state.level).toBe(1);
    expect(state.wave).toBe(0);
    expect(state.player.hp).toBe(state.player.maxHp);
    expect(state.player.x).toBe(180);
    expect(state.score).toBe(500);
    expect(state.enemies.map((enemy) => enemy.kind)).toEqual(LEVELS[1].waves[0].enemies);
  });

  it('reaches DJ Volt in the last wave of the third level', () => {
    const state = createGame();
    while (state.level < LEVELS.length - 1 || state.wave < LEVELS[2].waves.length - 1) {
      clearWave(state);
    }
    expect(state.level).toBe(2);
    expect(state.wave).toBe(3);
    expect(state.status).toBe('playing');
    expect(state.enemies).toHaveLength(1);
    expect(state.enemies[0].kind).toBe('boss');
    expect(state.enemies[0].x).toBeGreaterThan(WORLD_WIDTH / 2);
  });

  it('wins the game when the final boss is defeated by combat', () => {
    const state = createGame();
    state.level = LEVELS.length - 1;
    state.wave = LEVELS[state.level].waves.length - 1;
    state.enemies = [{ ...state.enemies[0], kind: 'boss', hp: 20, maxHp: 240, x: state.player.x + 70, y: state.player.y }];
    advance(state, attack, 0.1);
    expect(state.status).toBe('won');
    expect(state.enemies).toHaveLength(0);
    expect(state.score).toBe(1500);
    expect(state.banner).toBe('STAGE CLEAR');
  });

  it('ends the run when an enemy attack reduces health to zero', () => {
    const state = createGame();
    const enemy = state.enemies[0];
    state.player.hp = 8;
    enemy.x = state.player.x + 45;
    enemy.y = state.player.y;
    enemy.attackTimer = 0.19;
    enemy.didDamage = false;
    updateGame(state, idle, FIXED_STEP);
    expect(state.player.hp).toBe(0);
    expect(state.status).toBe('lost');
  });
});
