import Phaser from 'phaser';
import { createFighterArt } from './art';
import { TechnoSoundtrack } from './audio';
import { createStreet } from './street';
import { CombatEffects } from './effects';
import {
  createGame, updateGame, FIXED_STEP, LEVELS, WORLD_WIDTH,
  type EnemyState, type GameState, type InputState,
} from './gameLogic';

const WIDTH = 1280;
const HEIGHT = 720;

interface FighterView {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  animationKey: string;
  lastX: number;
  lastY: number;
  lastAttackSerial: number;
  defeated: boolean;
}

declare global {
  interface Window {
    streetsOfFist: {
      snapshot: () => { state: GameState; musicPlaying: boolean; control: string; paused: boolean };
    };
  }
}

export class StreetScene extends Phaser.Scene {
  private state = createGame();
  private readonly music = new TechnoSoundtrack();
  private player!: FighterView;
  private enemies = new Map<number, FighterView>();
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private started = false;
  private accumulator = 0;
  private startOverlay!: Phaser.GameObjects.Container;
  private endOverlay!: Phaser.GameObjects.Container;
  private endTitle!: Phaser.GameObjects.Text;
  private hud!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private bannerText!: Phaser.GameObjects.Text;
  private musicText!: Phaser.GameObjects.Text;
  private touchUi!: Phaser.GameObjects.Container;
  private stick!: Phaser.GameObjects.Arc;
  private touchPointer = -1;
  private touchOrigin = { x: 0, y: 0 };
  private touchMove = { x: 0, y: 0 };
  private touchAttack = false;
  private lastControl = 'keyboard';
  private previousEnemyHp = new Map<number, number>();
  private previousPlayerHp = this.state.player.hp;
  private effects!: CombatEffects;
  private hitStopRemaining = 0;
  private outcomeTimer?: Phaser.Time.TimerEvent;
  private renderedLevel = 0;
  private paused = false;
  private pauseOverlay!: Phaser.GameObjects.Container;
  private pauseButton!: Phaser.GameObjects.Container;
  private pauseLabel!: Phaser.GameObjects.Text;

  constructor() {
    super('street');
  }

  create(): void {
    createFighterArt(this);
    createStreet(this);
    this.effects = new CombatEffects(this);
    this.player = this.makeFighter('hero');
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,J,Z,SPACE') as Record<string, Phaser.Input.Keyboard.Key>;
    this.input.keyboard!.on('keydown', () => {
      this.lastControl = 'keyboard';
      this.start();
    });
    this.input.keyboard!.on('keydown-P', () => this.togglePause());
    this.input.keyboard!.on('keydown-ESC', () => this.togglePause());
    this.input.on('pointerdown', () => this.start());
    this.input.on('pointerup', () => {
      if (this.started && !this.paused && this.state.status === 'playing') void this.music.start();
    });
    this.makeHud();
    this.makeTouchControls();
    this.makeOverlays();
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, HEIGHT);
    this.cameras.main.setBackgroundColor('#070817');
    window.streetsOfFist = {
      snapshot: () => ({ state: this.state, musicPlaying: this.music.isPlaying, control: this.lastControl, paused: this.paused }),
    };
  }

  private makeFighter(key: string): FighterView {
    const shadow = this.add.ellipse(0, 0, 72, 19, 0x050611, 0.65);
    const sprite = this.add.sprite(0, 0, `${key}-idle-0`).setOrigin(0.5, 1);
    return {
      sprite, shadow, animationKey: '', lastX: Number.NaN, lastY: Number.NaN,
      lastAttackSerial: 0, defeated: false,
    };
  }

  private makeHud(): void {
    this.hud = this.add.graphics().setScrollFactor(0).setDepth(10000);
    this.add.text(32, 22, 'STREETS OF FIST', {
      fontFamily: 'monospace', fontSize: '25px', fontStyle: 'bold', color: '#f6e9cb',
      stroke: '#191126', strokeThickness: 5,
    }).setScrollFactor(0).setDepth(10001);
    this.scoreText = this.add.text(WIDTH - 32, 25, '', {
      fontFamily: 'monospace', fontSize: '22px', color: '#ffdc68', align: 'right',
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(10001);
    this.bannerText = this.add.text(WIDTH / 2, 150, '', {
      fontFamily: 'monospace', fontSize: '42px', fontStyle: 'bold', color: '#fff0cf',
      stroke: '#1a0c2d', strokeThickness: 8, align: 'center',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(10001);
    this.musicText = this.add.text(WIDTH - 32, HEIGHT - 24, '♪ 128 BPM  •  ORIGINAL SYNTH', {
      fontFamily: 'monospace', fontSize: '14px', color: '#70bdb7',
    }).setOrigin(1).setScrollFactor(0).setDepth(10001);
    this.add.text(32, HEIGHT - 25, 'MOVE  WASD / ARROWS / STICK     ATTACK  J / Z / SPACE / A', {
      fontFamily: 'monospace', fontSize: '14px', color: '#a7a2bd',
    }).setOrigin(0, 1).setScrollFactor(0).setDepth(10001);

    const pauseBackground = this.add.rectangle(WIDTH / 2, 30, 132, 40, 0x171326, 0.94)
      .setStrokeStyle(2, 0x69d8d0, 0.65).setInteractive({ useHandCursor: true });
    this.pauseLabel = this.add.text(WIDTH / 2, 30, 'PAUSE', {
      fontFamily: 'monospace', fontSize: '18px', fontStyle: 'bold', color: '#f6e9cb',
    }).setOrigin(0.5);
    this.pauseButton = this.add.container(0, 0, [pauseBackground, this.pauseLabel])
      .setScrollFactor(0).setDepth(11900).setVisible(false);
    pauseBackground.on('pointerdown', () => this.togglePause());
  }

  private makeTouchControls(): void {
    const coarse = window.matchMedia('(pointer: coarse)').matches || this.sys.game.device.input.touch || navigator.maxTouchPoints > 0;
    this.touchUi = this.add.container(0, 0).setScrollFactor(0).setDepth(11000).setVisible(coarse);
    const base = this.add.circle(130, 550, 76, 0x15182d, 0.65).setStrokeStyle(3, 0x69d8d0, 0.45);
    this.stick = this.add.circle(130, 550, 31, 0x69d8d0, 0.45);
    const attack = this.add.circle(1135, 550, 61, 0xb92d66, 0.62).setStrokeStyle(3, 0xffa1c7, 0.7);
    const attackLabel = this.add.text(1135, 550, 'HIT', { fontFamily: 'monospace', fontSize: '25px', color: '#fff4dc', fontStyle: 'bold' }).setOrigin(0.5);
    this.touchUi.add([base, this.stick, attack, attackLabel]);
    const moveZone = this.add.zone(130, 550, 230, 260).setScrollFactor(0).setInteractive();
    const attackZone = this.add.zone(1135, 550, 180, 200).setScrollFactor(0).setInteractive();
    moveZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.touchPointer = pointer.id;
      this.touchOrigin = { x: pointer.x, y: pointer.y };
      this.lastControl = 'touch';
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.id !== this.touchPointer || !pointer.isDown) return;
      const dx = pointer.x - this.touchOrigin.x;
      const dy = pointer.y - this.touchOrigin.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      const amount = Math.min(1, length / 55);
      this.touchMove = { x: (dx / length) * amount, y: (dy / length) * amount };
      this.stick.setPosition(130 + this.touchMove.x * 42, 550 + this.touchMove.y * 42);
    });
    const release = (pointer: Phaser.Input.Pointer) => {
      if (pointer.id === this.touchPointer) {
        this.touchPointer = -1;
        this.touchMove = { x: 0, y: 0 };
        this.stick.setPosition(130, 550);
      }
      this.touchAttack = false;
    };
    this.input.on('pointerup', release);
    this.input.on('pointerout', release);
    attackZone.on('pointerdown', () => {
      this.touchAttack = true;
      this.lastControl = 'touch';
    });
  }

  private makeOverlays(): void {
    const shade = this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x070817, 0.88).setOrigin(0);
    const kicker = this.add.text(WIDTH / 2, 174, 'AN ORIGINAL NEON-NOIR BEAT ’EM UP', {
      fontFamily: 'monospace', fontSize: '18px', color: '#52e3d6', letterSpacing: 2,
    }).setOrigin(0.5);
    const title = this.add.text(WIDTH / 2, 260, 'STREETS\nOF FIST', {
      fontFamily: 'monospace', fontSize: '82px', fontStyle: 'bold', color: '#fff0d2',
      stroke: '#a82067', strokeThickness: 10, align: 'center', lineSpacing: -18,
    }).setOrigin(0.5);
    const prompt = this.add.text(WIDTH / 2, 470, 'PRESS ATTACK OR TAP TO START', {
      fontFamily: 'monospace', fontSize: '23px', color: '#ffdb6e', fontStyle: 'bold',
    }).setOrigin(0.5);
    const sub = this.add.text(WIDTH / 2, 520, 'Clear 3 city districts. Defeat DJ Volt.\nHeadphones recommended.', {
      fontFamily: 'monospace', fontSize: '17px', color: '#b6b0c8', align: 'center', lineSpacing: 8,
    }).setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.35, duration: 600, yoyo: true, repeat: -1 });
    this.startOverlay = this.add.container(0, 0, [shade, kicker, title, prompt, sub]).setScrollFactor(0).setDepth(12000);

    const endShade = this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x070817, 0.82).setOrigin(0);
    this.endTitle = this.add.text(WIDTH / 2, 300, '', {
      fontFamily: 'monospace', fontSize: '62px', fontStyle: 'bold', color: '#fff0d2',
      stroke: '#a82067', strokeThickness: 8, align: 'center',
    }).setOrigin(0.5);
    const restart = this.add.text(WIDTH / 2, 420, 'PRESS ATTACK / TAP TO PLAY AGAIN', {
      fontFamily: 'monospace', fontSize: '21px', color: '#ffdb6e',
    }).setOrigin(0.5);
    this.endOverlay = this.add.container(0, 0, [endShade, this.endTitle, restart]).setScrollFactor(0).setDepth(12000).setVisible(false);

    const pauseShade = this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x070817, 0.72).setOrigin(0).setInteractive();
    const pauseTitle = this.add.text(WIDTH / 2, 300, 'PAUSED', {
      fontFamily: 'monospace', fontSize: '62px', fontStyle: 'bold', color: '#fff0d2',
      stroke: '#191126', strokeThickness: 8,
    }).setOrigin(0.5);
    const resume = this.add.text(WIDTH / 2, 400, 'PRESS P / ESC OR TAP TO RESUME', {
      fontFamily: 'monospace', fontSize: '21px', color: '#ffdb6e',
    }).setOrigin(0.5);
    this.pauseOverlay = this.add.container(0, 0, [pauseShade, pauseTitle, resume])
      .setScrollFactor(0).setDepth(11800).setVisible(false);
    pauseShade.on('pointerdown', () => this.togglePause());
  }

  private togglePause(): void {
    if (!this.started || this.state.status !== 'playing') return;
    this.paused = !this.paused;
    this.pauseOverlay.setVisible(this.paused);
    this.pauseLabel.setText(this.paused ? 'RESUME' : 'PAUSE');
    if (this.paused) {
      this.touchPointer = -1;
      this.touchMove = { x: 0, y: 0 };
      this.touchAttack = false;
      this.stick.setPosition(130, 550);
      this.anims.pauseAll();
      this.tweens.pauseAll();
      this.music.pause();
    } else {
      this.anims.resumeAll();
      this.tweens.resumeAll();
      void this.music.start();
    }
  }

  private start(): void {
    if (this.started) return;
    this.started = true;
    this.startOverlay.setVisible(false);
    this.pauseButton.setVisible(true);
    void this.music.start();
  }

  private restart(): void {
    this.outcomeTimer?.remove(false);
    this.outcomeTimer = undefined;
    this.state = createGame();
    this.renderedLevel = 0;
    this.cameras.main.scrollX = 0;
    for (const view of [this.player, ...this.enemies.values()]) {
      this.tweens.killTweensOf([view.sprite, view.shadow]);
      view.sprite.destroy();
      view.shadow.destroy();
    }
    this.enemies.clear();
    this.player = this.makeFighter('hero');
    this.previousEnemyHp.clear();
    this.previousPlayerHp = this.state.player.hp;
    this.effects.reset();
    this.hitStopRemaining = 0;
    this.endOverlay.setVisible(false);
    this.accumulator = 0;
  }

  private readInput(): InputState {
    const keyboardX = Number(this.cursors.right.isDown || this.keys.D.isDown) - Number(this.cursors.left.isDown || this.keys.A.isDown);
    const keyboardY = Number(this.cursors.down.isDown || this.keys.S.isDown) - Number(this.cursors.up.isDown || this.keys.W.isDown);
    const keyboardAttack = this.keys.J.isDown || this.keys.Z.isDown || this.keys.SPACE.isDown;
    let gamepadX = 0;
    let gamepadY = 0;
    let gamepadAttack = false;
    const pad = this.input.gamepad?.getPad(0);
    if (pad?.connected) {
      gamepadX = Math.abs(pad.leftStick.x) > 0.18 ? pad.leftStick.x : Number(pad.right) - Number(pad.left);
      gamepadY = Math.abs(pad.leftStick.y) > 0.18 ? pad.leftStick.y : Number(pad.down) - Number(pad.up);
      gamepadAttack = pad.A || pad.X;
      if (gamepadX || gamepadY || gamepadAttack) {
        this.lastControl = 'gamepad';
        this.start();
      }
    }
    return {
      moveX: keyboardX || gamepadX || this.touchMove.x,
      moveY: keyboardY || gamepadY || this.touchMove.y,
      attack: keyboardAttack || gamepadAttack || this.touchAttack,
    };
  }

  update(_time: number, deltaMs: number): void {
    const input = this.readInput();
    if (!this.started) {
      this.render();
      return;
    }
    if (this.paused) return;
    if (this.state.status !== 'playing') {
      if (input.attack && this.endOverlay.visible) this.restart();
      this.render();
      return;
    }
    if (this.hitStopRemaining > 0) {
      this.hitStopRemaining = Math.max(0, this.hitStopRemaining - deltaMs);
      this.render();
      return;
    }
    this.accumulator += Math.min(deltaMs / 1000, 0.25);
    while (this.accumulator >= FIXED_STEP) {
      updateGame(this.state, input, FIXED_STEP);
      this.accumulator -= FIXED_STEP;
    }
    for (const enemy of this.state.enemies) {
      const previous = this.previousEnemyHp.get(enemy.id);
      if (previous !== undefined && enemy.hp < previous) {
        const heavy = enemy.kind === 'boss';
        this.music.hit(heavy);
        this.effects.hit(enemy.x, enemy.y - 70, heavy);
        this.hitStopRemaining = Math.max(this.hitStopRemaining, heavy ? 75 : 45);
        this.cameras.main.shake(heavy ? 90 : 70, heavy ? 0.004 : 0.002);
      }
      this.previousEnemyHp.set(enemy.id, enemy.hp);
    }
    if (this.state.player.hp < this.previousPlayerHp) {
      this.music.hit(false);
      this.effects.hit(this.state.player.x, this.state.player.y - 70, false);
      this.hitStopRemaining = Math.max(this.hitStopRemaining, 45);
      this.cameras.main.shake(80, 0.003);
    }
    this.previousPlayerHp = this.state.player.hp;
    if (this.state.status !== 'playing' && !this.outcomeTimer) {
      this.outcomeTimer = this.time.delayedCall(650, () => {
        this.endTitle.setText(this.state.status === 'won' ? 'STAGE CLEAR!' : 'KNOCKED OUT');
        this.endOverlay.setVisible(true);
      });
    }
    this.render();
  }

  private render(): void {
    const p = this.state.player;
    this.positionFighter(this.player, p.x, p.y, p.facing, 1.1, p.flash > 0);
    const playerMoving = Number.isFinite(this.player.lastX) && Number.isFinite(this.player.lastY)
      && (this.player.lastX !== p.x || this.player.lastY !== p.y);
    const playerAction = this.state.status === 'won' ? 'victory'
      : this.state.status === 'lost' ? 'defeat'
        : p.flash > 0 ? 'hurt'
          : p.attackTimer > 0 ? 'attack'
            : playerMoving ? 'walk' : 'idle';
    this.setFighterAnimation(this.player, `hero-${playerAction}`, playerAction === 'attack' && p.attackSerial !== this.player.lastAttackSerial);
    this.player.lastAttackSerial = p.attackSerial;
    this.player.lastX = p.x;
    this.player.lastY = p.y;
    const liveIds = new Set<number>();
    for (const enemy of this.state.enemies) {
      liveIds.add(enemy.id);
      let view = this.enemies.get(enemy.id);
      if (!view) {
        view = this.makeFighter(enemy.kind);
        this.enemies.set(enemy.id, view);
      }
      const scale = enemy.kind === 'boss' ? 1.4 : enemy.kind === 'bruiser' ? 1.2 : 1.1;
      this.positionFighter(view, enemy.x, enemy.y, enemy.facing, scale, enemy.flash > 0);
      const moving = Number.isFinite(view.lastX) && Number.isFinite(view.lastY)
        && (view.lastX !== enemy.x || view.lastY !== enemy.y);
      const action = enemy.flash > 0 ? 'hurt' : enemy.attackTimer > 0 ? 'attack' : moving ? 'walk' : 'idle';
      const animationKey = `${enemy.kind}-${action}`;
      this.setFighterAnimation(view, animationKey, action === 'attack' && view.animationKey !== animationKey);
      view.lastX = enemy.x;
      view.lastY = enemy.y;
    }
    for (const [id, view] of this.enemies) {
      if (!liveIds.has(id) && !view.defeated) {
        view.defeated = true;
        this.previousEnemyHp.delete(id);
        view.sprite.clearTint();
        const kind = view.animationKey.split('-')[0];
        const heavy = kind === 'boss';
        this.music.hit(heavy);
        this.effects.hit(view.lastX, view.lastY - 70, heavy);
        this.hitStopRemaining = Math.max(this.hitStopRemaining, heavy ? 75 : 45);
        this.cameras.main.shake(heavy ? 90 : 70, heavy ? 0.004 : 0.002);
        this.setFighterAnimation(view, `${kind}-defeat`, true);
        this.tweens.add({
          targets: [view.sprite, view.shadow], alpha: 0, delay: 500, duration: 250,
          onComplete: () => {
            view.sprite.destroy();
            view.shadow.destroy();
            if (this.enemies.get(id) === view) this.enemies.delete(id);
          },
        });
      }
    }
    if (this.renderedLevel !== this.state.level) {
      this.renderedLevel = this.state.level;
      this.cameras.main.scrollX = 0;
    }
    const targetX = Phaser.Math.Clamp(p.x - WIDTH * 0.38, 0, WORLD_WIDTH - WIDTH);
    this.cameras.main.scrollX = Phaser.Math.Linear(this.cameras.main.scrollX, targetX, 0.08);
    this.drawHud();
  }

  private positionFighter(view: FighterView, x: number, y: number, facing: number, scale: number, flash: boolean): void {
    view.sprite.setPosition(x, y + 22).setScale(scale).setDepth(y);
    view.sprite.setFlipX(facing < 0);
    view.sprite.setTintFill(flash ? 0xffffff : 0xffffff);
    if (!flash) view.sprite.clearTint();
    view.shadow.setPosition(x, y + 20).setScale(scale).setDepth(y - 1);
  }

  private setFighterAnimation(view: FighterView, key: string, restart = false): void {
    if (view.animationKey !== key || restart) view.sprite.play(key, true);
    view.animationKey = key;
  }

  private drawHud(): void {
    const p = this.state.player;
    this.hud.clear();
    this.hud.fillStyle(0x171326, 0.95).fillRoundedRect(31, 60, 330, 28, 5);
    this.hud.fillStyle(p.hp > 30 ? 0x42d9c7 : 0xf34f73).fillRoundedRect(36, 65, 320 * (p.hp / p.maxHp), 18, 3);
    this.hud.fillStyle(0xffffff, 0.35).fillRect(40, 68, 305 * (p.hp / p.maxHp), 3);
    const boss = this.state.enemies.find((enemy) => enemy.kind === 'boss');
    if (boss) this.drawEnemyBar(boss);
    const level = LEVELS[this.state.level];
    this.scoreText.setText(`${String(this.state.score).padStart(6, '0')}\nLEVEL ${this.state.level + 1}/${LEVELS.length}  •  WAVE ${this.state.wave + 1}/${level.waves.length}`);
    this.bannerText.setText(this.state.bannerTimer > 0 ? this.state.banner : '').setAlpha(Math.min(1, this.state.bannerTimer));
    this.musicText.setColor(this.music.isPlaying ? '#70f5df' : '#77738a');
  }

  private drawEnemyBar(boss: EnemyState): void {
    this.hud.fillStyle(0x171326, 0.95).fillRoundedRect(WIDTH / 2 - 230, 64, 460, 25, 4);
    this.hud.fillStyle(0xc138d9).fillRoundedRect(WIDTH / 2 - 224, 69, 448 * (boss.hp / boss.maxHp), 15, 2);
    this.hud.lineStyle(1, 0xffdf6e, 0.8).strokeRoundedRect(WIDTH / 2 - 230, 64, 460, 25, 4);
  }
}
