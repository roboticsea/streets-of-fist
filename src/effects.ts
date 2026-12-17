import Phaser from 'phaser';

const SPARK_KEY = 'combat-spark';
const RING_KEY = 'combat-ring';

export class CombatEffects {
  private readonly live = new Set<Phaser.GameObjects.Image>();

  constructor(private readonly scene: Phaser.Scene) {
    const spark = scene.textures.createCanvas(SPARK_KEY, 8, 8);
    if (!spark) throw new Error(`Unable to create texture ${SPARK_KEY}`);
    spark.context.imageSmoothingEnabled = false;
    spark.context.fillStyle = '#ffffff';
    spark.context.fillRect(3, 0, 2, 8);
    spark.context.fillRect(0, 3, 8, 2);
    spark.context.fillRect(2, 2, 4, 4);
    spark.refresh();

    const ring = scene.textures.createCanvas(RING_KEY, 32, 32);
    if (!ring) throw new Error(`Unable to create texture ${RING_KEY}`);
    ring.context.imageSmoothingEnabled = false;
    ring.context.strokeStyle = '#fff2c7';
    ring.context.lineWidth = 2;
    ring.context.beginPath();
    ring.context.arc(16, 16, 13, 0, Math.PI * 2);
    ring.context.stroke();
    ring.refresh();
  }

  hit(x: number, y: number, heavy: boolean): void {
    const count = heavy ? 10 : 6;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      const distance = 35 + (i % 5) * 10;
      const spark = this.track(this.scene.add.image(x, y, SPARK_KEY)
        .setDepth(9000)
        .setTint(i % 2 === 0 ? 0xffcc4d : 0xffffff));
      this.scene.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        alpha: 0,
        duration: 180 + (i % 4) * 20,
        onComplete: () => this.release(spark),
      });
    }
    const ring = this.track(this.scene.add.image(x, y, RING_KEY).setDepth(9000).setScale(0.35));
    this.scene.tweens.add({
      targets: ring, alpha: 0, scale: 2.2, duration: 180,
      onComplete: () => this.release(ring),
    });
  }

  reset(): void {
    for (const image of this.live) {
      this.scene.tweens.killTweensOf(image);
      image.destroy();
    }
    this.live.clear();
  }

  private track<T extends Phaser.GameObjects.Image>(image: T): T {
    this.live.add(image);
    return image;
  }

  private release(image: Phaser.GameObjects.Image): void {
    this.live.delete(image);
    image.destroy();
  }
}
