
class AdventureTemplate extends Phaser.Scene {

    constructor() {
        super({ key: "AdventureTemplate" });

        this.score = 0;
        this.health = 100;
        this.hasKey = false;
        this.isGameOver = false;
        this.lastAttack = 0;

        this.direction = { x: 1, y: 0 };
    }

    init(data) {
        this.gameConfig = data || this.initialGameConfig || {};

        this.score = 0;
        this.health = this.gameConfig.player?.health || 100;
        this.hasKey = false;
        this.isGameOver = false;
        this.lastAttack = 0;

        this.direction = { x: 1, y: 0 };
    }

    create() {
        // World settings
        this.physics.world.setBounds(0, 0, 800, 600);

        // Background
        this.add.rectangle(400, 300, 800, 600, 0x183d32);

        // Decorative ground
        for (let i = 0; i < 35; i++) {
            const x = Phaser.Math.Between(20, 780);
            const y = Phaser.Math.Between(20, 580);

            this.add.circle(x, y, 3, 0x426b42, 0.5);
        }

        // Title
        this.add.text(400, 15, "TREASURE ISLAND", {
            fontSize: "25px",
            color: "#ffe28a",
            fontStyle: "bold"
        }).setOrigin(0.5);

        // Obstacles
        this.obstacles = this.physics.add.staticGroup();

        this.createObstacle(250, 180, 100, 35);
        this.createObstacle(500, 170, 110, 35);
        this.createObstacle(350, 350, 130, 35);
        this.createObstacle(600, 400, 100, 35);
        this.createObstacle(170, 450, 100, 35);

        // Player
        this.player = this.add.circle(80, 80, 17, 0x00cfff);

        this.physics.add.existing(this.player);

        this.player.body.setCircle(17);
        this.player.body.setCollideWorldBounds(true);

        this.physics.add.collider(this.player, this.obstacles);

        // Player controls
        this.cursors = this.input.keyboard.createCursorKeys();

        this.keys = this.input.keyboard.addKeys({
            W: Phaser.Input.Keyboard.KeyCodes.W,
            A: Phaser.Input.Keyboard.KeyCodes.A,
            S: Phaser.Input.Keyboard.KeyCodes.S,
            D: Phaser.Input.Keyboard.KeyCodes.D,
            SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE,
            R: Phaser.Input.Keyboard.KeyCodes.R
        });

        // Gems
        this.gems = this.physics.add.staticGroup();

        this.createGem(180, 120);
        this.createGem(400, 100);
        this.createGem(650, 120);
        this.createGem(120, 300);
        this.createGem(480, 300);
        this.createGem(720, 300);

        this.physics.add.overlap(
            this.player,
            this.gems,
            this.collectGem,
            null,
            this
        );

        // Enemies
        this.enemies = this.physics.add.group();

        this.createEnemy(350, 250);
        this.createEnemy(650, 250);
        this.createEnemy(500, 500);

        this.physics.add.collider(this.enemies, this.obstacles);

        this.physics.add.overlap(
            this.player,
            this.enemies,
            this.enemyAttack,
            null,
            this
        );

        // Key
        this.keyItem = this.add.rectangle(
            700, 80, 22, 22, 0xffd700
        );

        this.physics.add.existing(this.keyItem, true);

        this.add.text(700, 48, "KEY", {
            fontSize: "13px",
            color: "#ffffff"
        }).setOrigin(0.5);

        this.physics.add.overlap(
            this.player,
            this.keyItem,
            this.collectKey,
            null,
            this
        );

        // Treasure chest
        this.chest = this.add.rectangle(
            720, 520, 48, 38, 0x9b541f
        );

        this.add.rectangle(
            720, 505, 48, 8, 0xe5ad37
        );

        this.physics.add.existing(this.chest, true);

        this.add.text(720, 550, "TREASURE", {
            fontSize: "12px",
            color: "#ffe28a"
        }).setOrigin(0.5);

        this.physics.add.overlap(
            this.player,
            this.chest,
            this.openChest,
            null,
            this
        );

        // HUD
        this.scoreText = this.add.text(20, 45, "Gems: 0", {
            fontSize: "18px",
            color: "#ffffff"
        });

        this.healthText = this.add.text(20, 72, "Health: " + this.health, {
            fontSize: "18px",
            color: "#ff7777"
        });

        this.keyText = this.add.text(20, 99, "Key: Not collected", {
            fontSize: "16px",
            color: "#ffe28a"
        });

        this.add.text(400, 575,
            "Move: WASD / Arrow Keys    Attack: SPACE",
            {
                fontSize: "14px",
                color: "#ffffff"
            }
        ).setOrigin(0.5);

        // Restart keyboard shortcut
        this.input.keyboard.on("keydown-R", () => {
            if (this.isGameOver) {
                this.scene.restart();
            }
        });
    }

    createObstacle(x, y, width, height) {
        const obstacle = this.add.rectangle(
            x, y, width, height, 0x654321
        );

        this.physics.add.existing(obstacle, true);

        this.obstacles.add(obstacle);

        this.add.rectangle(
            x, y - height / 2 + 5, width, 8, 0x997044
        );
    }

    createGem(x, y) {
        const gem = this.add.circle(
            x, y, 10, 0x00ffff
        );

        this.gems.add(gem);
    }

    createEnemy(x, y) {
        const enemy = this.add.circle(
            x, y, 16, 0xe53935
        );

        this.physics.add.existing(enemy);

        enemy.body.setCircle(16);
        enemy.body.setCollideWorldBounds(true);

        enemy.health = 2;
        enemy.lastDamage = 0;

        this.enemies.add(enemy);
    }

    update() {
        if (this.isGameOver) return;

        const speed = 190;

        let velocityX = 0;
        let velocityY = 0;

        if (this.cursors.left.isDown || this.keys.A.isDown) {
            velocityX = -speed;
        } else if (this.cursors.right.isDown || this.keys.D.isDown) {
            velocityX = speed;
        }

        if (this.cursors.up.isDown || this.keys.W.isDown) {
            velocityY = -speed;
        } else if (this.cursors.down.isDown || this.keys.S.isDown) {
            velocityY = speed;
        }

        this.player.body.setVelocity(velocityX, velocityY);

        if (velocityX !== 0 || velocityY !== 0) {
            const length = Math.sqrt(
                velocityX * velocityX + velocityY * velocityY
            );

            this.direction.x = velocityX / length;
            this.direction.y = velocityY / length;
        }

        // Attack with SPACE
        if (Phaser.Input.Keyboard.JustDown(this.keys.SPACE)) {
            this.attack();
        }

        // Enemy movement
        this.enemies.children.iterate((enemy) => {
            if (!enemy || !enemy.active) return;

            this.physics.moveToObject(
                enemy,
                this.player,
                55
            );
        });

        // Update HUD
        this.healthText.setText("Health: " + this.health);
    }

    collectGem(player, gem) {
        gem.destroy();

        this.score += 10;

        this.scoreText.setText("Gems: " + this.score);
    }

    collectKey(player, key) {
        if (this.hasKey) return;

        this.hasKey = true;

        key.destroy();

        this.keyText.setText("Key: Collected!");

        this.add.text(400, 130, "You found the treasure key!", {
            fontSize: "20px",
            color: "#ffe28a",
            fontStyle: "bold"
        }).setOrigin(0.5);
    }

    enemyAttack(player, enemy) {
        if (this.isGameOver) return;

        const now = this.time.now;

        if (now - enemy.lastDamage < 1000) return;

        enemy.lastDamage = now;

        this.health -= 10;

        this.healthText.setText("Health: " + this.health);

        // Knockback
        const angle = Phaser.Math.Angle.Between(
            enemy.x,
            enemy.y,
            player.x,
            player.y
        );

        player.body.setVelocity(
            Math.cos(angle) * 250,
            Math.sin(angle) * 250
        );

        if (this.health <= 0) {
            this.endGame(false);
        }
    }

    attack() {
        const now = this.time.now;

        if (now - this.lastAttack < 400) return;

        this.lastAttack = now;

        // Visual attack effect
        const slashX = this.player.x + this.direction.x * 35;
        const slashY = this.player.y + this.direction.y * 35;

        const slash = this.add.circle(
            slashX,
            slashY,
            24,
            0xffff00,
            0.6
        );

        this.tweens.add({
            targets: slash,
            alpha: 0,
            scale: 1.8,
            duration: 180,
            onComplete: () => slash.destroy()
        });

        // Damage nearby enemies
        this.enemies.children.iterate((enemy) => {
            if (!enemy || !enemy.active) return;

            const distance = Phaser.Math.Distance.Between(
                this.player.x,
                this.player.y,
                enemy.x,
                enemy.y
            );

            if (distance <= 75) {
                enemy.health--;

                if (enemy.health <= 0) {
                    enemy.destroy();

                    this.score += 20;

                    this.scoreText.setText(
                        "Gems: " + this.score
                    );
                } else {
                    enemy.setFillStyle(0xff9999);
                }
            }
        });
    }

    openChest() {
        if (this.isGameOver) return;

        if (!this.hasKey) {
            if (!this.messageText) {
                this.messageText = this.add.text(
                    400, 160,
                    "Find the golden key first!",
                    {
                        fontSize: "20px",
                        color: "#ffdd55",
                        fontStyle: "bold"
                    }
                ).setOrigin(0.5);

                this.time.delayedCall(2000, () => {
                    if (this.messageText) {
                        this.messageText.destroy();
                        this.messageText = null;
                    }
                });
            }

            return;
        }

        this.endGame(true);
    }

    endGame(won) {
        if (this.isGameOver) return;

        this.isGameOver = true;

        this.physics.pause();

        const title = won ? "TREASURE FOUND!" : "GAME OVER";

        const color = won ? "#ffe28a" : "#ff5555";

        this.add.rectangle(
            400, 300, 800, 600, 0x000000, 0.75
        );

        this.add.text(400, 230, title, {
            fontSize: "42px",
            color,
            fontStyle: "bold"
        }).setOrigin(0.5);

        this.add.text(
            400, 295,
            "Final Score: " + this.score,
            {
                fontSize: "25px",
                color: "#ffffff"
            }
        ).setOrigin(0.5);

        const restartButton = this.add.text(
            400, 370,
            "PLAY AGAIN",
            {
                fontSize: "24px",
                color: "#ffffff",
                backgroundColor: "#167d55",
                padding: {
                    x: 25,
                    y: 15
                }
            }
        ).setOrigin(0.5);

        restartButton.setInteractive({ useHandCursor: true });

        restartButton.on("pointerdown", () => {
            this.scene.restart();
        });
    }
}

window.AdventureTemplate = AdventureTemplate;
