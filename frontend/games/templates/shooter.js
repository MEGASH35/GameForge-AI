
class ShooterTemplate extends Phaser.Scene {

    constructor() {
        super({ key: "ShooterTemplate" });
    }

    init(gameConfig) {
        this.gameConfig = gameConfig;
        this.playerHealth = gameConfig.player?.health || 100;
        this.playerSpeed = 300;
        this.score = 0;
        this.isGameOver = false;
    }

    create() {

        // Background
        this.cameras.main.setBackgroundColor("#080b25");

        // Create stars
        for (let i = 0; i < 100; i++) {
            const x = Phaser.Math.Between(0, 800);
            const y = Phaser.Math.Between(0, 600);

            this.add.circle(x, y, 1.5, 0xffffff)
                .setAlpha(Math.random());
        }

        // Player spaceship
        this.player = this.add.triangle(
            400, 500,
            0, 35,
            20, 0,
            40, 35,
            0x00ffff
        );

        // Enable player physics
        this.physics.add.existing(this.player);

        this.player.body.setCollideWorldBounds(true);
        this.player.body.setSize(35, 35);

        // Keyboard controls
        this.keys = this.input.keyboard.addKeys({
            W: Phaser.Input.Keyboard.KeyCodes.W,
            A: Phaser.Input.Keyboard.KeyCodes.A,
            S: Phaser.Input.Keyboard.KeyCodes.S,
            D: Phaser.Input.Keyboard.KeyCodes.D,
            UP: Phaser.Input.Keyboard.KeyCodes.UP,
            DOWN: Phaser.Input.Keyboard.KeyCodes.DOWN,
            LEFT: Phaser.Input.Keyboard.KeyCodes.LEFT,
            RIGHT: Phaser.Input.Keyboard.KeyCodes.RIGHT,
            SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE
        });

        // Bullets group
        this.bullets = this.physics.add.group();

        // Enemies group
        this.enemies = this.physics.add.group();

        // Score display
        this.scoreText = this.add.text(
            20, 20,
            "Score: 0",
            {
                fontSize: "22px",
                color: "#ffffff"
            }
        );

        // Health display
        this.healthText = this.add.text(
            650, 20,
            "Health: " + this.playerHealth,
            {
                fontSize: "18px",
                color: "#00ff99"
            }
        );

        // Shooting
        this.input.keyboard.on("keydown-SPACE", () => {
            if (!this.isGameOver) {
                this.shootBullet();
            }
        });

        // Enemy spawning
        this.time.addEvent({
            delay: 1200,
            callback: this.spawnEnemy,
            callbackScope: this,
            loop: true
        });

        // Bullet hits enemy
        this.physics.add.overlap(
            this.bullets,
            this.enemies,
            this.hitEnemy,
            null,
            this
        );

        // Enemy hits player
        this.physics.add.overlap(
            this.player,
            this.enemies,
            this.hitPlayer,
            null,
            this
        );

        // Instruction
        this.add.text(
            250, 570,
            "WASD / Arrows: Move | SPACE: Shoot",
            {
                fontSize: "15px",
                color: "#ffffff"
            }
        );
    }

    update() {

        if (!this.player || this.isGameOver) {
            return;
        }

        // Reset movement
        this.player.body.setVelocity(0);

        // Left and right
        if (this.keys.A.isDown || this.keys.LEFT.isDown) {
            this.player.body.setVelocityX(-this.playerSpeed);
        }

        if (this.keys.D.isDown || this.keys.RIGHT.isDown) {
            this.player.body.setVelocityX(this.playerSpeed);
        }

        // Up and down
        if (this.keys.W.isDown || this.keys.UP.isDown) {
            this.player.body.setVelocityY(-this.playerSpeed);
        }

        if (this.keys.S.isDown || this.keys.DOWN.isDown) {
            this.player.body.setVelocityY(this.playerSpeed);
        }

        // Move enemies downward
        this.enemies.children.iterate((enemy) => {
            if (!enemy) return;

            if (enemy.y > 620) {
                enemy.destroy();
            }
        });

        // Remove bullets outside screen
        this.bullets.children.iterate((bullet) => {
            if (!bullet) return;

            if (bullet.y < -20) {
                bullet.destroy();
            }
        });
    }

    shootBullet() {

        const bullet = this.add.rectangle(
            this.player.x,
            this.player.y - 30,
            6,
            18,
            0xffff00
        );

        this.physics.add.existing(bullet);

        this.bullets.add(bullet);

        bullet.body.setVelocityY(-500);
    }

    spawnEnemy() {

        if (this.isGameOver) return;

        const x = Phaser.Math.Between(40, 760);

        const enemy = this.add.rectangle(
            x,
            30,
            35,
            35,
            0xff3333
        );

        this.physics.add.existing(enemy);

        this.enemies.add(enemy);

        enemy.body.setVelocityY(100);
    }

    hitEnemy(bullet, enemy) {

        bullet.destroy();
        enemy.destroy();

        this.score += 10;

        this.scoreText.setText(
            "Score: " + this.score
        );
    }

    hitPlayer(player, enemy) {

        enemy.destroy();

        this.playerHealth -= 10;

        this.healthText.setText(
            "Health: " + this.playerHealth
        );

        if (this.playerHealth <= 0) {
            this.gameOver();
        }
    }

    gameOver() {

        this.isGameOver = true;

        this.player.body.setVelocity(0);

        this.add.text(
            260, 250,
            "GAME OVER",
            {
                fontSize: "45px",
                color: "#ff3333",
                fontStyle: "bold"
            }
        );

        this.add.text(
            280, 320,
            "Final Score: " + this.score,
            {
                fontSize: "24px",
                color: "#ffffff"
            }
        );

        this.add.text(
            275, 370,
            "Click Restart to play again",
            {
                fontSize: "18px",
                color: "#00ffff"
            }
        );
    }

}

window.ShooterTemplate = ShooterTemplate;
