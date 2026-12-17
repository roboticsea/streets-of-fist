export const WORLD_WIDTH = 5120;
export const FLOOR_TOP = 385;
export const FLOOR_BOTTOM = 600;
export const FIXED_STEP = 1 / 60;

export type EnemyKind = 'punk' | 'bruiser' | 'boss';
export type GameStatus = 'playing' | 'won' | 'lost';

export interface InputState {
  moveX: number;
  moveY: number;
  attack: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  facing: -1 | 1;
  attackTimer: number;
  attackCooldown: number;
  attackSerial: number;
  invulnerable: number;
  flash: number;
}

export interface EnemyState {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  facing: -1 | 1;
  attackTimer: number;
  attackCooldown: number;
  didDamage: boolean;
  lastHitBy: number;
  flash: number;
}

export interface GameState {
  player: PlayerState;
  enemies: EnemyState[];
  level: number;
  wave: number;
  waveDelay: number;
  status: GameStatus;
  score: number;
  elapsed: number;
  banner: string;
  bannerTimer: number;
}

export interface WaveSpec {
  label: string;
  enemies: EnemyKind[];
}

export interface LevelSpec {
  name: string;
  waves: WaveSpec[];
}

export const LEVELS: LevelSpec[] = [
  {
    name: 'NEON ALLEY',
    waves: [
      { label: 'NEON ALLEY', enemies: ['punk', 'punk'] },
      { label: 'BACK STREET', enemies: ['punk', 'bruiser', 'punk'] },
      { label: 'THE CLUB', enemies: ['bruiser', 'punk', 'bruiser'] },
      { label: 'BLOCK PARTY', enemies: ['bruiser', 'bruiser'] },
    ],
  },
  {
    name: 'MIDTOWN',
    waves: [
      { label: 'MARKET ROW', enemies: ['punk', 'punk', 'bruiser'] },
      { label: 'UNDERGROUND', enemies: ['bruiser', 'punk', 'punk'] },
      { label: 'POWER GRID', enemies: ['bruiser', 'bruiser', 'punk'] },
      { label: "VOLT'S RUN", enemies: ['bruiser', 'bruiser', 'bruiser'] },
    ],
  },
  {
    name: 'VOLT DISTRICT',
    waves: [
      { label: 'THE CLUB', enemies: ['punk', 'bruiser', 'punk'] },
      { label: 'VIP LINE', enemies: ['bruiser', 'bruiser'] },
      { label: 'MAIN ROOM', enemies: ['bruiser', 'punk', 'bruiser'] },
      { label: 'BOSS: DJ VOLT', enemies: ['boss'] },
    ],
  },
];

const STATS: Record<EnemyKind, { hp: number; speed: number; damage: number; reach: number; score: number }> = {
  punk: { hp: 40, speed: 112, damage: 8, reach: 70, score: 100 },
  bruiser: { hp: 70, speed: 82, damage: 12, reach: 78, score: 250 },
  boss: { hp: 240, speed: 104, damage: 16, reach: 100, score: 1500 },
};

export function createGame(): GameState {
  const state: GameState = {
    player: {
      x: 180, y: 510, hp: 100, maxHp: 100, facing: 1,
      attackTimer: 0, attackCooldown: 0, attackSerial: 0, invulnerable: 0, flash: 0,
    },
    enemies: [], level: 0, wave: 0, waveDelay: 0, status: 'playing', score: 0, elapsed: 0,
    banner: LEVELS[0].name, bannerTimer: 2,
  };
  spawnWave(state);
  return state;
}

function spawnWave(state: GameState): void {
  const level = LEVELS[state.level];
  const spec = level.waves[state.wave];
  const progress = state.wave / Math.max(1, level.waves.length - 1);
  const baseX = 520 + progress * (WORLD_WIDTH - 1040);
  state.enemies = spec.enemies.map((kind, index) => {
    const stats = STATS[kind];
    return {
      id: state.level * 100 + state.wave * 10 + index + 1,
      kind,
      x: Math.min(baseX + index * 105, WORLD_WIDTH - 70),
      y: FLOOR_TOP + 55 + ((index * 83 + state.wave * 47) % 150),
      hp: stats.hp, maxHp: stats.hp, facing: -1 as const,
      attackTimer: 0, attackCooldown: 0.7 + index * 0.2,
      didDamage: false, lastHitBy: -1, flash: 0,
    };
  });
  state.banner = state.wave === 0 ? level.name : spec.label;
  state.bannerTimer = 2;
}

export function updateGame(state: GameState, input: InputState, dt: number): void {
  if (state.status !== 'playing') return;
  state.elapsed += dt;
  state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  const p = state.player;
  p.attackTimer = Math.max(0, p.attackTimer - dt);
  p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  p.invulnerable = Math.max(0, p.invulnerable - dt);
  p.flash = Math.max(0, p.flash - dt);

  if (input.attack && p.attackCooldown <= 0) {
    p.attackTimer = 0.3;
    p.attackCooldown = 0.34;
    p.attackSerial += 1;
  }

  const moveScale = p.attackTimer > 0 ? 0.3 : 1;
  const length = Math.hypot(input.moveX, input.moveY) || 1;
  const mx = Math.abs(input.moveX) > 1 ? input.moveX / length : input.moveX;
  const my = Math.abs(input.moveY) > 1 ? input.moveY / length : input.moveY;
  p.x = clamp(p.x + mx * 220 * moveScale * dt, 45, WORLD_WIDTH - 45);
  p.y = clamp(p.y + my * 155 * moveScale * dt, FLOOR_TOP, FLOOR_BOTTOM);
  if (Math.abs(input.moveX) > 0.1) p.facing = input.moveX < 0 ? -1 : 1;

  if (p.attackTimer > 0.1 && p.attackTimer < 0.23) {
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0 || enemy.lastHitBy === p.attackSerial) continue;
      const dx = (enemy.x - p.x) * p.facing;
      if (dx > -15 && dx < 112 && Math.abs(enemy.y - p.y) < 58) {
        enemy.hp = Math.max(0, enemy.hp - 20);
        enemy.lastHitBy = p.attackSerial;
        enemy.flash = 0.12;
        enemy.attackTimer = 0;
        enemy.x += p.facing * 18;
        if (enemy.hp === 0) state.score += STATS[enemy.kind].score;
      }
    }
  }

  for (const enemy of state.enemies) {
    enemy.flash = Math.max(0, enemy.flash - dt);
    if (enemy.hp <= 0) continue;
    enemy.attackCooldown = Math.max(0, enemy.attackCooldown - dt);
    const stats = STATS[enemy.kind];
    const dx = p.x - enemy.x;
    const dy = p.y - enemy.y;
    enemy.facing = dx < 0 ? -1 : 1;

    if (enemy.attackTimer > 0) {
      const before = enemy.attackTimer;
      enemy.attackTimer = Math.max(0, enemy.attackTimer - dt);
      if (before > 0.18 && enemy.attackTimer <= 0.18 && !enemy.didDamage) {
        enemy.didDamage = true;
        if (Math.abs(dx) < stats.reach + 15 && Math.abs(dy) < 55 && p.invulnerable <= 0) {
          p.hp = Math.max(0, p.hp - stats.damage);
          p.invulnerable = 0.75;
          p.flash = 0.18;
          if (p.hp === 0) state.status = 'lost';
        }
      }
    } else if (Math.abs(dx) < stats.reach && Math.abs(dy) < 48 && enemy.attackCooldown <= 0) {
      enemy.attackTimer = enemy.kind === 'boss' ? 0.58 : 0.48;
      enemy.attackCooldown = enemy.kind === 'boss' ? 0.85 : 1.25;
      enemy.didDamage = false;
    } else {
      const distance = Math.hypot(dx, dy * 1.5);
      if (distance > 5 && distance < 850) {
        enemy.x += (dx / distance) * stats.speed * dt;
        enemy.y = clamp(enemy.y + (dy * 1.5 / distance) * stats.speed * 0.65 * dt, FLOOR_TOP, FLOOR_BOTTOM);
      }
    }
  }

  state.enemies = state.enemies.filter((enemy) => enemy.hp > 0);
  if (state.enemies.length === 0 && state.status === 'playing') {
    const level = LEVELS[state.level];
    if (state.wave === level.waves.length - 1 && state.level === LEVELS.length - 1) {
      state.status = 'won';
      state.banner = 'STAGE CLEAR';
      state.bannerTimer = Number.POSITIVE_INFINITY;
    } else {
      if (state.waveDelay === 0 && state.wave === level.waves.length - 1) {
        state.banner = 'LEVEL CLEAR';
        state.bannerTimer = 1.6;
      }
      state.waveDelay += dt;
      if (state.waveDelay >= 1.6) {
        state.waveDelay = 0;
        if (state.wave === level.waves.length - 1) {
          state.level += 1;
          state.wave = 0;
          state.player.x = 180;
          state.player.y = 510;
          state.player.facing = 1;
          state.player.hp = state.player.maxHp;
          state.player.attackTimer = 0;
          state.player.attackCooldown = 0;
          state.player.invulnerable = 0;
          state.player.flash = 0;
        } else {
          state.wave += 1;
        }
        spawnWave(state);
      }
    }
  } else {
    state.waveDelay = 0;
  }
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
