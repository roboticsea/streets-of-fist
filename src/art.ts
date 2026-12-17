import Phaser from 'phaser';

export interface Palette {
  skin: string;
  hair: string;
  jacket: string;
  shirt: string;
  pants: string;
  shoes: string;
  gloves: string;
}

export const PLAYER_PALETTE: Palette = {
  skin: '#d89a72', hair: '#171528', jacket: '#24d6c8', shirt: '#e8f6ef',
  pants: '#242340', shoes: '#e8f6ef', gloves: '#ffcc4d',
};

export const ENEMY_PALETTES = {
  punk: { skin: '#b87555', hair: '#f054a7', jacket: '#6d397d', shirt: '#18182b', pants: '#30243c', shoes: '#aa9cbc', gloves: '#e14d72' },
  bruiser: { skin: '#8c573f', hair: '#17111b', jacket: '#e36139', shirt: '#3b1725', pants: '#302333', shoes: '#17111b', gloves: '#f3bb4d' },
  boss: { skin: '#c48665', hair: '#e7e5f2', jacket: '#b132e6', shirt: '#111326', pants: '#171a37', shoes: '#42f5e6', gloves: '#ffdf4d' },
} satisfies Record<string, Palette>;

export type FighterKind = 'hero' | 'punk' | 'bruiser' | 'boss';
export type FighterAction = 'idle' | 'walk' | 'attack' | 'hurt' | 'defeat' | 'victory';

type Point = readonly [number, number];
type Tones = { dark: string; base: string; light: string };
type ActionName = Exclude<FighterAction, 'victory'>;
type AnimationConfig = { frames: number; fps: number; repeat: number };

interface Pose {
  x: number;
  top: number;
  hip: number;
  lean: number;
  headX: number;
  headY: number;
  frontArm: [Point, Point, Point];
  backArm: [Point, Point, Point];
  frontLeg: [Point, Point, Point];
  backLeg: [Point, Point, Point];
}

const INK = '#11101f';
const FRAME_WIDTH = 96;
const FRAME_HEIGHT = 128;
const GRID_WIDTH = 48;
const GRID_HEIGHT = 64;
const FOOT_Y = 60;
const ACTIONS: Record<ActionName, AnimationConfig> = {
  idle: { frames: 4, fps: 6, repeat: -1 },
  walk: { frames: 8, fps: 12, repeat: -1 },
  attack: { frames: 5, fps: 18, repeat: 0 },
  hurt: { frames: 2, fps: 12, repeat: 0 },
  defeat: { frames: 5, fps: 10, repeat: 0 },
};

function tone(color: string, amount: number): string {
  const value = Number.parseInt(color.slice(1), 16);
  const channel = (shift: number) => Math.max(0, Math.min(255, ((value >> shift) & 255) + amount));
  return `#${[channel(16), channel(8), channel(0)].map((part) => part.toString(16).padStart(2, '0')).join('')}`;
}

function tones(color: string): Tones {
  return { dark: tone(color, -38), base: color, light: tone(color, 35) };
}

function rect(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function poly(ctx: CanvasRenderingContext2D, color: string, points: Point[], outline = true): void {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'miter';
    ctx.stroke();
  }
}

function segment(ctx: CanvasRenderingContext2D, a: Point, b: Point, width: number, color: string): void {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy) || 1;
  const nx = Math.round((-dy / length) * width / 2);
  const ny = Math.round((dx / length) * width / 2);
  poly(ctx, color, [
    [a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny],
    [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny],
  ]);
}

function joint(ctx: CanvasRenderingContext2D, point: Point, radius: number, color: string): void {
  const [x, y] = point;
  poly(ctx, color, [
    [x - radius + 1, y - radius], [x + radius - 1, y - radius],
    [x + radius, y - radius + 1], [x + radius, y + radius - 1],
    [x + radius - 1, y + radius], [x - radius + 1, y + radius],
    [x - radius, y + radius - 1], [x - radius, y - radius + 1],
  ]);
}

function drawLimb(ctx: CanvasRenderingContext2D, points: [Point, Point, Point], width: number, color: string, glove: string): void {
  const shades = tones(color);
  segment(ctx, points[0], points[1], width, shades.base);
  segment(ctx, points[1], points[2], Math.max(3, width - 1), shades.dark);
  joint(ctx, points[1], Math.floor(width / 2), shades.base);
  segment(ctx, [points[0][0] - 1, points[0][1]], [points[1][0] - 1, points[1][1]], 1, shades.light);
  joint(ctx, points[2], 3, tones(glove).base);
  rect(ctx, tones(glove).light, points[2][0], points[2][1] - 2, 2, 1);
}

function drawLeg(ctx: CanvasRenderingContext2D, points: [Point, Point, Point], width: number, palette: Palette): void {
  const pants = tones(palette.pants);
  segment(ctx, points[0], points[1], width, pants.dark);
  segment(ctx, points[1], points[2], Math.max(3, width - 1), pants.base);
  joint(ctx, points[1], Math.floor(width / 2), pants.base);
  rect(ctx, pants.light, points[1][0] - 1, points[1][1], 1, 4);
  const [x, y] = points[2];
  const shoes = tones(palette.shoes);
  poly(ctx, shoes.base, [[x - 3, y - 2], [x + 2, y - 2], [x + 5, y + 1], [x + 5, y + 3], [x - 4, y + 3], [x - 5, y + 1]]);
  rect(ctx, shoes.light, x - 3, y + 1, 7, 1);
  rect(ctx, INK, x - 4, y + 3, 9, 1);
}

function metrics(kind: FighterKind): { width: number; leg: number; arm: number } {
  if (kind === 'bruiser') return { width: 18, leg: 6, arm: 6 };
  if (kind === 'boss') return { width: 16, leg: 5, arm: 5 };
  if (kind === 'punk') return { width: 12, leg: 4, arm: 4 };
  return { width: 14, leg: 5, arm: 5 };
}

function makePose(kind: FighterKind, action: FighterAction, frame: number): Pose {
  const { width } = metrics(kind);
  let x = 23;
  let top = 24;
  let hip = 39;
  let lean = 1;
  let frontFoot: Point = [29, 57];
  let backFoot: Point = [18, 57];
  let frontKnee: Point = [28, 48];
  let backKnee: Point = [19, 48];
  let frontElbow: Point = [34, 32];
  let frontHand: Point = [32, 39];
  let backElbow: Point = [15, 32];
  let backHand: Point = [18, 38];

  if (action === 'idle') {
    const breath = [0, -1, -1, 0][frame];
    top += breath;
    frontHand = [32, 39 + breath];
    backHand = [18, 38 + breath];
  } else if (action === 'walk') {
    const phase = frame * Math.PI / 4;
    const stride = Math.round(Math.sin(phase) * 7);
    const liftFront = Math.max(0, Math.round(Math.cos(phase) * 3));
    const liftBack = Math.max(0, Math.round(-Math.cos(phase) * 3));
    frontFoot = [27 + stride, 57 - liftFront];
    backFoot = [20 - stride, 57 - liftBack];
    frontKnee = [26 + Math.round(stride * 0.45), 47 - Math.floor(liftFront / 2)];
    backKnee = [21 - Math.round(stride * 0.45), 47 - Math.floor(liftBack / 2)];
    frontElbow = [32 - Math.round(stride * 0.45), 32];
    frontHand = [31 - Math.round(stride * 0.65), 38];
    backElbow = [16 + Math.round(stride * 0.45), 32];
    backHand = [18 + Math.round(stride * 0.65), 38];
    top += frame % 2;
    hip += frame % 2;
  } else if (action === 'attack') {
    const hands: Point[] = [[26, 34], [37, 27], [43, 27], [35, 30], [32, 38]];
    const elbows: Point[] = [[27, 29], [34, 28], [36, 27], [34, 30], [33, 33]];
    frontHand = hands[frame];
    frontElbow = elbows[frame];
    backElbow = [17, 28];
    backHand = [23, 23];
    lean = [-2, 2, 3, 2, 1][frame];
    x -= frame === 0 ? 1 : 0;
    frontFoot = [30 + (frame === 2 ? 2 : 0), 57];
    backFoot = [17, 57];
    frontKnee = [29, 48];
  } else if (action === 'hurt') {
    lean = frame === 0 ? -5 : -2;
    x -= frame === 0 ? 3 : 1;
    top += frame === 0 ? 2 : 1;
    frontElbow = [31, 28];
    frontHand = [27, 23];
    backElbow = [12, 30];
    backHand = [11, 35];
    frontFoot = [30, 57];
    backFoot = [15, 57];
  } else if (action === 'defeat') {
    const drop = [0, 3, 8, 14, 0][frame];
    top += drop;
    hip += Math.min(drop, 10);
    lean = [-2, -5, -8, -10, 0][frame];
    x -= [0, 1, 3, 5, 0][frame];
    frontKnee = [29, 48 + Math.floor(drop / 2)];
    backKnee = [18, 47 + Math.floor(drop / 2)];
    frontFoot = [31, 57];
    backFoot = [14, 57];
    frontElbow = [31 - drop, 30 + drop];
    frontHand = [29 - drop, 36 + Math.min(drop, 8)];
    backElbow = [13, 29 + drop];
    backHand = [10, 36 + Math.min(drop, 8)];
  } else if (action === 'victory') {
    const rise = [0, 2, 5, 8, 10, 10][frame];
    frontElbow = [33, 31 - rise];
    frontHand = [31, 34 - rise * 2];
    backElbow = [15, 33];
    backHand = [18, 39];
    top -= frame >= 4 ? 1 : 0;
  }

  const shoulderY = top + 3;
  const shoulderFront: Point = [x + lean + Math.floor(width / 2) - 1, shoulderY];
  const shoulderBack: Point = [x + lean - Math.floor(width / 2) + 1, shoulderY];
  const frontHip: Point = [x + 3, hip];
  const backHip: Point = [x - 3, hip];
  return {
    x, top, hip, lean, headX: x + lean + 2, headY: top - 8,
    frontArm: [shoulderFront, frontElbow, frontHand],
    backArm: [shoulderBack, backElbow, backHand],
    frontLeg: [frontHip, frontKnee, frontFoot],
    backLeg: [backHip, backKnee, backFoot],
  };
}

function drawTorso(ctx: CanvasRenderingContext2D, kind: FighterKind, palette: Palette, pose: Pose): void {
  const { width } = metrics(kind);
  const jacket = tones(palette.jacket);
  const left = pose.x + pose.lean - Math.floor(width / 2);
  const right = pose.x + pose.lean + Math.floor(width / 2);
  poly(ctx, jacket.base, [
    [left + 1, pose.top], [right - 1, pose.top], [right + 1, pose.top + 4],
    [pose.x + Math.floor(width / 2) - 1, pose.hip], [pose.x - Math.floor(width / 2) + 1, pose.hip],
    [left - 1, pose.top + 4],
  ]);
  poly(ctx, jacket.dark, [[left, pose.top + 3], [left + 4, pose.top + 5], [pose.x - 2, pose.hip - 1], [pose.x - Math.floor(width / 2) + 1, pose.hip]], false);
  poly(ctx, tones(palette.shirt).base, [[pose.x + pose.lean - 2, pose.top + 2], [pose.x + pose.lean + 3, pose.top + 2], [pose.x + 3, pose.hip - 2], [pose.x - 1, pose.hip - 2]]);
  poly(ctx, jacket.light, [[left + 2, pose.top + 1], [pose.x + pose.lean, pose.top + 7], [pose.x - 1, pose.top + 11], [left + 3, pose.top + 5]], false);
  poly(ctx, jacket.dark, [[right - 2, pose.top + 2], [pose.x + pose.lean + 2, pose.top + 8], [pose.x + 2, pose.hip - 3], [right - 1, pose.hip - 2]], false);
  rect(ctx, INK, pose.x - Math.floor(width / 2) + 1, pose.hip - 1, width - 2, 2);
  rect(ctx, '#d8b85c', pose.x, pose.hip - 1, 2, 2);
  rect(ctx, jacket.light, right - 3, pose.top + 8, 1, 5);
  if (kind === 'punk') {
    rect(ctx, '#dad3df', left + 1, pose.top + 4, 1, 1);
    rect(ctx, '#dad3df', right - 2, pose.top + 4, 1, 1);
  }
  if (kind === 'boss') {
    poly(ctx, jacket.dark, [[pose.x - 7, pose.hip - 3], [pose.x - 1, pose.hip - 2], [pose.x - 3, 51], [pose.x - 10, 49]]);
    poly(ctx, jacket.base, [[pose.x + 1, pose.hip - 2], [pose.x + 7, pose.hip - 3], [pose.x + 10, 49], [pose.x + 3, 51]]);
    rect(ctx, '#42f5e6', pose.x - 8, pose.top + 7, 1, 13);
    rect(ctx, '#ffdf4d', pose.x + 7, pose.top + 7, 1, 13);
  }
}

function drawHead(ctx: CanvasRenderingContext2D, kind: FighterKind, palette: Palette, pose: Pose, frame: number): void {
  const skin = tones(palette.skin);
  const hair = tones(palette.hair);
  const x = pose.headX;
  const y = pose.headY;
  rect(ctx, skin.dark, x - 2, y + 5, 5, 5);
  poly(ctx, skin.base, [[x - 5, y - 5], [x + 4, y - 5], [x + 6, y - 2], [x + 6, y + 1], [x + 8, y + 2], [x + 5, y + 4], [x + 3, y + 7], [x - 3, y + 6], [x - 5, y + 2]]);
  rect(ctx, skin.light, x + 3, y - 2, 2, 4);
  rect(ctx, skin.dark, x - 4, y + 2, 2, 3);
  rect(ctx, INK, x + 2, y - 1, 2, 1);
  rect(ctx, '#f4e7d4', x + 3, y, 1, 1);
  rect(ctx, INK, x + 4, y + 5, 2, 1);
  rect(ctx, hair.dark, x - 5, y - 5, 9, 3);
  rect(ctx, hair.base, x - 5, y - 4, 3, 6);

  if (kind === 'hero') {
    poly(ctx, hair.base, [[x - 6, y - 5], [x - 3, y - 8], [x + 1, y - 7], [x + 3, y - 9], [x + 6, y - 5], [x + 4, y - 3], [x - 1, y - 4]]);
    rect(ctx, hair.light, x - 1, y - 7, 3, 1);
  } else if (kind === 'punk') {
    const sway = frame % 3 === 1 ? 1 : 0;
    poly(ctx, hair.base, [[x - 4, y - 5], [x - 4, y - 10], [x - 2, y - 8], [x - 1, y - 13], [x + 1, y - 9], [x + 3 + sway, y - 12], [x + 3, y - 5]]);
    rect(ctx, hair.light, x, y - 10, 1, 5);
    rect(ctx, '#e8d9df', x - 5, y + 1, 1, 2);
  } else if (kind === 'bruiser') {
    rect(ctx, hair.base, x - 5, y - 7, 10, 3);
    rect(ctx, hair.light, x - 3, y - 7, 6, 1);
    rect(ctx, hair.dark, x + 1, y + 6, 4, 2);
    rect(ctx, INK, x + 1, y - 2, 4, 1);
  } else {
    poly(ctx, hair.base, [[x - 6, y - 4], [x - 6, y - 9], [x - 3, y - 7], [x - 1, y - 11], [x + 1, y - 7], [x + 5, y - 10], [x + 6, y - 3], [x + 4, y + 4], [x + 2, y], [x - 3, y + 3], [x - 5, y + 7]]);
    rect(ctx, hair.light, x - 2, y - 8, 2, 5);
    rect(ctx, '#42f5e6', x - 7, y - 3, 2, 7);
    rect(ctx, '#42f5e6', x + 5, y - 4, 2, 6);
    rect(ctx, '#ffdf4d', x - 6, y - 4, 11, 1);
  }
}

function drawGrounded(ctx: CanvasRenderingContext2D, kind: FighterKind, palette: Palette): void {
  const jacket = tones(palette.jacket);
  const pants = tones(palette.pants);
  const skin = tones(palette.skin);
  const hair = tones(palette.hair);
  drawLimb(ctx, [[22, 52], [14, 55], [7, 57]], metrics(kind).arm, palette.jacket, palette.gloves);
  drawLeg(ctx, [[21, 55], [13, 56], [5, 56]], metrics(kind).leg, palette);
  drawLeg(ctx, [[24, 57], [17, 58], [10, 57]], metrics(kind).leg, palette);
  poly(ctx, jacket.base, [[20, 49], [31, 48], [35, 53], [30, 58], [18, 58], [16, 54]]);
  poly(ctx, jacket.light, [[21, 50], [29, 49], [31, 51], [21, 53]], false);
  rect(ctx, palette.shirt, 28, 50, 4, 5);
  rect(ctx, INK, 18, 56, 13, 2);
  drawLimb(ctx, [[30, 53], [27, 58], [20, 58]], metrics(kind).arm, palette.jacket, palette.gloves);
  poly(ctx, skin.base, [[33, 47], [41, 46], [44, 49], [43, 55], [36, 56], [32, 53]]);
  rect(ctx, skin.light, 39, 48, 3, 2);
  rect(ctx, INK, 40, 51, 2, 1);
  rect(ctx, INK, 40, 54, 3, 1);
  if (kind === 'punk') {
    poly(ctx, hair.base, [[34, 48], [34, 43], [37, 45], [39, 40], [41, 46], [44, 43], [43, 49]]);
  } else if (kind === 'boss') {
    poly(ctx, hair.base, [[33, 48], [34, 43], [37, 45], [40, 41], [42, 46], [45, 45], [44, 51], [42, 54], [41, 47]]);
    rect(ctx, '#42f5e6', 43, 48, 2, 6);
  } else {
    poly(ctx, hair.base, [[33, 48], [34, 44], [40, 43], [44, 47], [42, 49], [36, 47]]);
    rect(ctx, hair.light, 36, 44, 4, 1);
  }
}

function drawFrame(ctx: CanvasRenderingContext2D, kind: FighterKind, palette: Palette, action: FighterAction, frame: number): void {
  ctx.clearRect(0, 0, GRID_WIDTH, GRID_HEIGHT);
  if (action === 'defeat' && frame === 4) {
    drawGrounded(ctx, kind, palette);
    return;
  }
  const pose = makePose(kind, action, frame);
  drawLeg(ctx, pose.backLeg, metrics(kind).leg, palette);
  drawLimb(ctx, pose.backArm, metrics(kind).arm, palette.jacket, palette.gloves);
  drawLeg(ctx, pose.frontLeg, metrics(kind).leg, palette);
  drawTorso(ctx, kind, palette, pose);
  drawHead(ctx, kind, palette, pose, frame);
  drawLimb(ctx, pose.frontArm, metrics(kind).arm, palette.jacket, palette.gloves);
  if (action === 'victory' && frame >= 4) {
    rect(ctx, '#fff0a8', pose.frontArm[2][0] - 1, pose.frontArm[2][1] - 5, 2, 2);
  }
}

function addAnimation(scene: Phaser.Scene, kind: FighterKind, action: FighterAction, frames: number, fps: number, repeat: number): void {
  const key = `${kind}-${action}`;
  scene.anims.create({
    key,
    frames: Array.from({ length: frames }, (_, frameIndex) => ({ key: `${key}-${frameIndex}` })),
    frameRate: fps,
    repeat,
  });
}

export function createFighterArt(scene: Phaser.Scene): void {
  const buffer = document.createElement('canvas');
  buffer.width = GRID_WIDTH;
  buffer.height = GRID_HEIGHT;
  const ctx = buffer.getContext('2d');
  if (!ctx) throw new Error('Unable to create fighter drawing canvas');
  ctx.imageSmoothingEnabled = false;

  const kinds: FighterKind[] = ['hero', 'punk', 'bruiser', 'boss'];
  for (const kind of kinds) {
    const palette = kind === 'hero' ? PLAYER_PALETTE : ENEMY_PALETTES[kind];
    for (const [actionName, config] of Object.entries(ACTIONS) as [ActionName, AnimationConfig][]) {
      for (let frameIndex = 0; frameIndex < config.frames; frameIndex += 1) {
        const key = `${kind}-${actionName}-${frameIndex}`;
        const texture = scene.textures.createCanvas(key, FRAME_WIDTH, FRAME_HEIGHT);
        if (!texture) throw new Error(`Unable to create texture ${key}`);
        texture.context.imageSmoothingEnabled = false;
        drawFrame(ctx, kind, palette, actionName, frameIndex);
        texture.context.clearRect(0, 0, FRAME_WIDTH, FRAME_HEIGHT);
        texture.context.drawImage(buffer, 0, 0, FRAME_WIDTH, FRAME_HEIGHT);
        texture.refresh();
      }
      addAnimation(scene, kind, actionName, config.frames, config.fps, config.repeat);
    }
  }
  for (let frameIndex = 0; frameIndex < 6; frameIndex += 1) {
    const key = `hero-victory-${frameIndex}`;
    const texture = scene.textures.createCanvas(key, FRAME_WIDTH, FRAME_HEIGHT);
    if (!texture) throw new Error(`Unable to create texture ${key}`);
    texture.context.imageSmoothingEnabled = false;
    drawFrame(ctx, 'hero', PLAYER_PALETTE, 'victory', frameIndex);
    texture.context.clearRect(0, 0, FRAME_WIDTH, FRAME_HEIGHT);
    texture.context.drawImage(buffer, 0, 0, FRAME_WIDTH, FRAME_HEIGHT);
    texture.refresh();
  }
  addAnimation(scene, 'hero', 'victory', 6, 8, 0);
}
