import Phaser from 'phaser';
import { FLOOR_BOTTOM, WORLD_WIDTH } from './gameLogic';

const HEIGHT = 720;
const ART_WIDTH = 2560;

function bakeLayer(scene: Phaser.Scene, graphics: Phaser.GameObjects.Graphics, scrollFactor: number, depth: number): void {
  for (let x = 0; x < WORLD_WIDTH; x += ART_WIDTH) {
    scene.add.renderTexture(x, 0, ART_WIDTH, HEIGHT).setOrigin(0).setScrollFactor(scrollFactor).setDepth(depth).draw(graphics);
  }
  graphics.destroy();
}

function drawSky(scene: Phaser.Scene): void {
  const sky = scene.add.graphics();
  const bands = [0x070817, 0x090a1d, 0x0c0d24, 0x101129, 0x14142e, 0x181732];
  for (let i = 0; i < bands.length; i += 1) sky.fillStyle(bands[i]).fillRect(0, i * 58, ART_WIDTH, 58);
  sky.fillStyle(0x181732).fillRect(0, 348, ART_WIDTH, 100);

  for (let i = 0; i < Math.floor(ART_WIDTH / 2560) * 105; i += 1) {
    const x = (i * 173 + 41) % ART_WIDTH;
    const y = 18 + (i * 67) % 245;
    const bright = i % 7 === 0;
    sky.fillStyle(bright ? 0xa5e7e0 : 0x676784, bright ? 0.8 : 0.55).fillRect(x, y, bright ? 3 : 2, bright ? 3 : 2);
    if (bright) {
      sky.fillStyle(0xa5e7e0, 0.25).fillRect(x - 3, y + 1, 9, 1);
      sky.fillStyle(0xa5e7e0, 0.25).fillRect(x + 1, y - 3, 1, 9);
    }
  }

  sky.fillStyle(0x34304f).fillCircle(1060, 110, 70);
  sky.fillStyle(0x4b4564).fillCircle(1057, 106, 65);
  sky.fillStyle(0x5b536f).fillRect(1018, 72, 30, 8);
  sky.fillStyle(0x5b536f).fillRect(1080, 126, 24, 6);
  sky.fillStyle(0x101129).fillCircle(1086, 91, 63);
  sky.fillStyle(0x82738b, 0.35).fillRect(1000, 114, 6, 18);

  for (let x = -80, index = 0; x < ART_WIDTH; x += 150, index += 1) {
    const height = 105 + (index * 43) % 120;
    const top = 352 - height;
    sky.fillStyle(index % 2 ? 0x111329 : 0x0d1024).fillRect(x, top, 142, height + 96);
    sky.fillStyle(0x24213b).fillRect(x + 8, top - 6, 126, 6);
    if (index % 3 === 0) {
      sky.fillStyle(0x0b0e20).fillRect(x + 65, top - 34, 6, 28);
      sky.fillStyle(0xd14e91, 0.6).fillRect(x + 66, top - 36, 4, 4);
    }
    for (let wy = top + 18; wy < 330; wy += 34) {
      for (let wx = x + 18; wx < x + 126; wx += 34) {
        sky.fillStyle((wx + wy + index) % 4 === 0 ? 0x4b3855 : 0x17182e).fillRect(wx, wy, 10, 13);
      }
    }
  }
  bakeLayer(scene, sky, 0.15, -100);
}

function drawFireEscape(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  g.fillStyle(0x0a0c18).fillRect(x, y, 104, 6);
  g.lineStyle(2, 0x51445c, 0.9).strokeRect(x, y - 27, 104, 28);
  for (let rail = x + 8; rail < x + 104; rail += 16) g.fillStyle(0x51445c).fillRect(rail, y - 26, 2, 26);
  g.lineStyle(3, 0x393247, 1);
  g.beginPath().moveTo(x + 82, y + 5).lineTo(x + 28, y + 47).strokePath();
  for (let step = 0; step < 5; step += 1) {
    g.fillStyle(0x51445c).fillRect(x + 68 - step * 10, y + 11 + step * 8, 22, 2);
  }
}

function drawStorefronts(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  const materials = [0x242039, 0x1c2639, 0x302137, 0x202b38];
  for (let x = 0, index = 0; x < ART_WIDTH; x += 260, index += 1) {
    const base = materials[index % materials.length];
    const height = 190 + (index * 47) % 150;
    const top = 350 - height;
    g.fillStyle(0x0b0d1b).fillRect(x - 3, top - 4, 256, height + 69);
    g.fillStyle(base).fillRect(x, top, 250, height + 65);
    g.fillStyle(index % 2 ? 0x151b2c : 0x191526).fillRect(x + 8, top + 8, 234, height - 2);
    g.fillStyle(index % 2 ? 0x354154 : 0x413049).fillRect(x + 12, top + 12, 5, height - 12);
    g.fillStyle(0x0f1222).fillRect(x + 237, top + 8, 7, height + 48);
    g.fillStyle(0x51415b).fillRect(x + 12, top - 9, 226, 9);
    g.fillStyle(index % 2 ? 0x36b9b2 : 0xb43b80, 0.5).fillRect(x + 16, top - 7, 108, 2);

    for (let wy = top + 30; wy < 278; wy += 48) {
      for (let wx = x + 28; wx < x + 220; wx += 58) {
        const lit = (wx + wy + index) % 3 !== 0;
        g.fillStyle(0x090c18).fillRect(wx - 4, wy - 4, 34, 34);
        g.fillStyle(lit ? 0x65455e : 0x111625).fillRect(wx, wy, 26, 25);
        if (lit) {
          g.fillStyle(index % 2 ? 0xd68c83 : 0xb46c9a, 0.55).fillRect(wx + 3, wy + 3, 20, 5);
          g.fillStyle(0xf0b77d, 0.18).fillRect(wx + 4, wy + 10, 5, 12);
        }
        g.fillStyle(0x29283c).fillRect(wx + 12, wy, 2, 25);
        g.fillStyle(0x0a0d19).fillRect(wx - 5, wy + 26, 36, 4);
        g.fillStyle(0x4b3b58).fillRect(wx - 4, wy + 26, 34, 1);
      }
    }

    if (index % 2 === 0) drawFireEscape(g, x + 118, top + 104);
    if (index % 3 === 1) {
      g.fillStyle(0x111421).fillRect(x + 175, top + 58, 48, 32);
      g.fillStyle(0x52606a).fillRect(x + 178, top + 61, 42, 26);
      g.fillStyle(0x242e3a).fillRect(x + 182, top + 65, 34, 18);
      for (let slit = 0; slit < 4; slit += 1) g.fillStyle(0x6e7a80).fillRect(x + 184, top + 67 + slit * 4, 30, 1);
      g.fillStyle(0x0b0e19).fillRect(x + 182, top + 90, 4, 9);
      g.fillStyle(0x0b0e19).fillRect(x + 212, top + 90, 4, 9);
    }

    g.fillStyle(0x090b19).fillRect(x + 18, 282, 214, 70);
    g.fillStyle(index % 2 ? 0x173b43 : 0x401b3b).fillRect(x + 24, 288, 202, 58);
    g.lineStyle(3, index % 2 ? 0x43f5df : 0xff5ea8, 0.85).strokeRect(x + 28, 291, 194, 54);
    g.lineStyle(1, index % 2 ? 0xb2fff2 : 0xffb1d3, 0.5).strokeRect(x + 32, 295, 186, 46);
    g.fillStyle(0x070a15).fillRect(x + 24, 347, 202, 7);

    const awning = index % 2 ? 0x1f8f8b : 0x9d315f;
    g.fillStyle(0x090b16).fillRect(x + 8, 351, 234, 10);
    for (let stripe = 0; stripe < 12; stripe += 1) {
      g.fillStyle(stripe % 2 ? 0xc4b7b0 : awning).fillRect(x + 10 + stripe * 19, 352, 19, 12);
      g.fillStyle(stripe % 2 ? 0x807782 : awning).fillRect(x + 10 + stripe * 19, 364, 19, 5);
    }
    g.fillStyle(0x0b0c18).fillRect(x + 26, 369, 198, 46);
    g.fillStyle(0x1d2634).fillRect(x + 32, 374, 82, 36);
    g.fillStyle(0x243a43).fillRect(x + 121, 374, 97, 36);
    g.fillStyle(0x43f5df, 0.18).fillRect(x + 36, 377, 4, 29);
    g.fillStyle(0xff5ea8, 0.17).fillRect(x + 126, 377, 5, 29);
    g.fillStyle(0x070a14).fillRect(x + 115, 369, 5, 46);
  }

  g.lineStyle(2, 0x090b16, 1);
  for (let x = -80; x < ART_WIDTH; x += 520) {
    g.beginPath().moveTo(x, 104).lineTo(x + 260, 128).lineTo(x + 520, 96).strokePath();
    g.fillStyle(0x373047).fillRect(x + 250, 124, 4, 10);
  }

  bakeLayer(scene, g, 0.55, -90);

  const signs = [
    { text: 'NOODLES', color: '#ff5ea8' },
    { text: '24 HOUR', color: '#43f5df' },
    { text: 'ARCADE', color: '#ff5ea8' },
    { text: 'VOLT CLUB', color: '#43f5df' },
  ];
  let signIndex = 0;
  for (let tileX = 0; tileX < WORLD_WIDTH; tileX += ART_WIDTH) {
    for (let x = 330, index = 0; x < ART_WIDTH - 180; x += 535, index += 1) {
      const sign = signs[index % signs.length];
      const buildingX = Math.round((x - 30) / 260) * 260;
      const text = scene.add.text(tileX + buildingX + 125, 302, sign.text, {
        fontFamily: 'monospace', fontSize: sign.text === '24 HOUR' ? '23px' : '24px',
        color: sign.color, fontStyle: 'bold', stroke: '#160d25', strokeThickness: 2,
      }).setOrigin(0.5, 0).setScrollFactor(0.55).setDepth(-90).setAlpha(0.72);
      if (text.width > 174) text.setScale(174 / text.width);
      scene.tweens.add({ targets: text, alpha: 1, duration: 700 + signIndex * 100, yoyo: true, repeat: -1 });
      signIndex += 1;
    }
  }
}

function drawGameplayStreet(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0x27233b).fillRect(0, 350, ART_WIDTH, 65);
  g.fillStyle(0x4b3b58).fillRect(0, 350, ART_WIDTH, 5);
  g.fillStyle(0x67546c).fillRect(0, 355, ART_WIDTH, 2);
  for (let x = 0; x < ART_WIDTH; x += 96) {
    g.fillStyle(0x171829).fillRect(x, 358, 2, 54);
    g.fillStyle(0x342c45).fillRect(x + 3, 359, 2, 50);
    g.fillStyle(0x1a1a2c).fillRect(x, 384, 96, 2);
    if (x % 192 === 0) g.fillStyle(0x746071, 0.45).fillRect(x + 24, 367, 18, 2);
  }
  g.fillStyle(0x131525).fillRect(0, 415, ART_WIDTH, HEIGHT - 415);
  g.fillStyle(0x090c18).fillRect(0, 415, ART_WIDTH, 9);
  g.fillStyle(0x222238).fillRect(0, 429, ART_WIDTH, 3);
  g.fillStyle(0x343047).fillRect(0, 433, ART_WIDTH, 2);
  for (let x = 22; x < ART_WIDTH; x += 74) {
    g.fillStyle(0x080b15).fillRect(x, 418, 30, 3);
    g.fillStyle(0x4b4054).fillRect(x + 3, 417, 12, 2);
  }

  for (let x = 60; x < ART_WIDTH; x += 240) {
    g.fillStyle(0xa28a5b, 0.38).fillRect(x, 650, 120, 5);
    g.fillStyle(0xd0b873, 0.18).fillRect(x + 8, 650, 56, 1);
    g.fillStyle(0x4a4052, 0.3).fillRect(x + 70, 470, 80, 4);
  }

  for (let center = 340, group = 0; center < ART_WIDTH - 180; center += 535, group += 1) {
    for (let strip = 0; strip < 15; strip += 1) {
      const y = 426 + strip * 13;
      const width = 32 + ((strip * 37 + group * 19) % 126);
      const x = center - width / 2 + ((strip * 23) % 29) - 14;
      g.fillStyle(group % 2 ? 0x42e9db : 0xff4f9d, Math.max(0.025, 0.18 - strip * 0.009)).fillRect(x, y, width, strip % 3 === 0 ? 4 : 2);
      if (strip % 4 === 0) g.fillStyle(0xe5b2d1, 0.08).fillRect(x + 12, y, width * 0.35, 1);
    }
  }

  for (let x = 180; x < ART_WIDTH; x += 520) {
    g.fillStyle(0x080a15).fillRect(x, 335, 8, 80);
    g.fillStyle(0x3f3c52).fillRect(x + 2, 343, 2, 70);
    g.fillStyle(0x080a15).fillRect(x - 5, 411, 18, 5);
    g.fillStyle(0x43f5df, 0.7).fillCircle(x + 4, 335, 8);
    g.fillStyle(0xc0fff3, 0.8).fillRect(x + 2, 330, 4, 4);
    g.fillStyle(0x43f5df, 0.08).fillTriangle(x - 45, 415, x + 55, 415, x + 4, 338);
  }

  for (let x = 440; x < ART_WIDTH; x += 690) {
    g.fillStyle(0x070a13).fillRect(x, 622, 62, 17);
    g.fillStyle(0x343547).fillRect(x + 3, 624, 56, 12);
    for (let slit = 0; slit < 7; slit += 1) g.fillStyle(0x0b0e19).fillRect(x + 7 + slit * 7, 625, 3, 10);
  }
  for (let x = 270; x < ART_WIDTH; x += 610) {
    g.fillStyle(0x8f8790, 0.5).fillRect(x, 634, 15, 8);
    g.fillStyle(0x3e3b4a, 0.7).fillRect(x + 3, 636, 10, 1);
    g.fillStyle(0xa69a91, 0.35).fillRect(x + 27, 645, 9, 5);
  }
  g.fillStyle(0x12121e).fillRect(0, FLOOR_BOTTOM + 42, ART_WIDTH, 8);
  bakeLayer(scene, g, 1, -80);
}

function addSteam(scene: Phaser.Scene): void {
  for (let x = 520; x < WORLD_WIDTH; x += 900) {
    for (let particleIndex = 0; particleIndex < 4; particleIndex += 1) {
      const startX = x + (particleIndex % 2) * 12 - 6;
      const startY = 610;
      const puff = scene.add.ellipse(startX, startY, 18 + particleIndex * 3, 11 + particleIndex * 2, 0xa8d8d4, 0.3)
        .setDepth(-70);
      scene.tweens.add({
        targets: puff, y: startY - 80, alpha: 0, scaleX: 0.4, scaleY: 0.4,
        duration: 1600, delay: particleIndex * 300, repeat: -1,
      });
    }
  }
}

export function createStreet(scene: Phaser.Scene): void {
  drawSky(scene);
  drawStorefronts(scene);
  drawGameplayStreet(scene);
  addSteam(scene);
}
