
class PlatformerTemplate extends Phaser.Scene {

    constructor() {
        super({ key: "PlatformerTemplate" });
    }

    init(data) {
        this.gameConfig = data || this.initialGameConfig || {};

        this.level = this.gameConfig.level || 1;
        this.score = this.gameConfig.score || 0;
        this.health = this.gameConfig.health || 100;
        this.isGameOver = false;
        this.isLevelComplete = false;
        this.lastDamageTime = 0;
        this.playerSpeed = 240;

        this.worldWidth = 2200;
    }

    create() {
        this.physics.world.setBounds(0, 0, this.worldWidth, 600);
        this.physics.world.gravity.y = 900;

        this.createBackground();
        this.createPlatforms();
        this.createPlayer();
        this.createCoins();
        this.createEnemies();
        this.createSpikes();
        this.createFinish();
        this.createControls();
        this.createHUD();

        this.physics.add.collider(this.player, this.platforms);
        this.physics.add.collider(this.enemies, this.platforms);

        this.physics.add.overlap(
            this.player,
            this.coins,
            this.collectCoin,
            null,
            this
        );

        this.physics.add.overlap(
            this.player,
            this.enemies,
            this.hitEnemy,
            null,
            this
        );

        this.physics.add.overlap(
            this.player,
            this.spikes,
            this.hitSpike,
            null,
            this
        );

        this.physics.add.overlap(
            this.player,
            this.finish,
            this.completeLevel,
            null,
            this
        );

        // Camera follows player
        this.cameras.main.setBounds(0, 0, this.worldWidth, 600);
        this.cameras.main.startFollow(this.player, true, 0.08, 0.08);

        this.cameras.main.setBackgroundColor("#75c9ff");

        this.add.text(
            20, 570,
            "A/D or Arrows: Move     SPACE/W/UP: Jump",
            {
                fontSize: "15px",
                color: "#ffffff",
                backgroundColor: "#00000099",
                padding: { x: 10, y: 6 }
            }
        ).setScrollFactor(0).setDepth(100);
    }

    createBackground() {

        // Sky
        this.add.rectangle(
            1100, 300, this.worldWidth, 600, 0x75c9ff
        ).setScrollFactor(0.1);

        // Clouds
        for (let i = 0; i < 12; i++) {
            const x = 150 + i * 180;

            this.add.circle(x, 100 + (i % 3) * 35, 30, 0xffffff);
            this.add.circle(x + 30, 95 + (i % 3) * 35, 35, 0xffffff);
            this.add.circle(x + 65, 105 + (i % 3) * 35, 25, 0xffffff);
        }

        // Jungle trees
        for (let i = 0; i < 22; i++) {
            const x = 80 + i * 100;

            this.add.rectangle(
                x, 470, 20, 150, 0x75421c
            );

            this.add.circle(
                x, 390, 55, 0x16803a
            );

            this.add.circle(
                x - 30, 420, 35, 0x229b45
            );
        }
    }

    createPlatforms() {

        this.platforms = this.physics.add.staticGroup();

        // Main ground
        this.addPlatform(
            this.worldWidth / 2,
            585,
            this.worldWidth,
            40,
            0x347a32
        );

        // Level-specific platform layouts
        let positions = [];

        if (this.level === 1) {
            positions = [
                [250, 470, 150],
                [500, 390, 150],
                [780, 470, 150],
                [1050, 370, 150],
                [1350, 450, 150],
                [1650, 350, 150],
                [1900, 450, 150]
            ];
        }
        else if (this.level === 2) {
            positions = [
                [200, 460, 130],
                [420, 350, 130],
                [650, 430, 120],
                [850, 300, 130],
                [1100, 400, 120],
                [1350, 290, 130],
                [1600, 390, 120],
                [1850, 300, 130]
            ];
        }
        else {
            positions = [
                [180, 450, 120],
                [380, 330, 110],
                [600, 420, 110],
                [800, 300, 110],
                [1030, 410, 100],
                [1250, 280, 110],
                [1480, 390, 100],
                [1700, 260, 110],
                [1950, 400, 120]
            ];
        }

        positions.forEach(position => {
            this.addPlatform(
                position[0],
                position[1],
                position[2],
                20,
                0x79502b
            );
        });
    }

    addPlatform(x, y, width, height, color) {

        const platform = this.add.rectangle(
            x, y, width, height, color
        );

        this.physics.add.existing(platform, true);

        this.platforms.add(platform);

        return platform;
    }

    createPlayer() {

        this.player = this.add.rectangle(
            100, 500, 35, 45, 0xff3333
        );

        this.physics.add.existing(this.player);

        this.player.body.setCollideWorldBounds(true);
        this.player.body.setSize(35, 45);
        this.player.body.setMaxVelocity(400, 800);
        this.player.body.setBounce(0);

    }

    createControls() {

        this.cursors = this.input.keyboard.createCursorKeys();

        this.keys = this.input.keyboard.addKeys({
            A: Phaser.Input.Keyboard.KeyCodes.A,
            D: Phaser.Input.Keyboard.KeyCodes.D,
            W: Phaser.Input.Keyboard.KeyCodes.W,
            SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE
        });

    }

    createCoins() {

        this.coins = this.physics.add.staticGroup();

        const coinPositions = [
            [250, 425],
            [500, 345],
            [780, 425],
            [1050, 325],
            [1350, 405],
            [1650, 305],
            [1900, 405]
        ];

        coinPositions.forEach(position => {

            const coin = this.add.circle(
                position[0],
                position[1],
                12,
                0xffd700
            );

            this.physics.add.existing(coin, true);
            this.coins.add(coin);
        });
    }

    createEnemies() {

        this.enemies = this.physics.add.group();

        const enemyCount = this.level === 1 ? 4 :
                           this.level === 2 ? 6 : 8;

        for (let i = 0; i < enemyCount; i++) {

            const x = 400 + i * 220;

            const enemy = this.add.rectangle(
                x, 520, 35, 35, 0xff4444
            );

            this.physics.add.existing(enemy);

            enemy.body.setCollideWorldBounds(true);
            enemy.body.setBounce(0);
            enemy.body.setGravityY(900);

            enemy.direction = 1;
            enemy.speed = 70 + this.level * 25;

            this.enemies.add(enemy);
        }
    }

    createSpikes() {

        this.spikes = this.physics.add.staticGroup();

        const spikePositions = this.level === 1
            ? [650, 1200, 1750]
            : this.level === 2
                ? [350, 750, 1150, 1550, 1900]
                : [300, 600, 950, 1300, 1650, 1950];

        spikePositions.forEach(x => {

            const spike = this.add.triangle(
                x, 555,
                -20, 20,
                0, -20,
                20, 20,
                0xff2222
            );

            this.physics.add.existing(spike, true);
            spike.body.setSize(40, 40);
            this.spikes.add(spike);
        });
    }

    createFinish() {

        this.finish = this.physics.add.staticGroup();

        const flagPole = this.add.rectangle(
            2100, 510, 10, 140, 0x333333
        );

        const flag = this.add.triangle(
            2130, 465,
            -25, -20,
            -25, 20,
            30, 0,
            0xff0000
        );

        this.add.text(
            2040, 550,
            "FINISH",
            {
                fontSize: "16px",
                color: "#ffffff",
                fontStyle: "bold"
            }
        );

        this.physics.add.existing(flagPole, true);
        this.finish.add(flagPole);

        // Invisible finish trigger
        const trigger = this.add.rectangle(
            2100, 500, 65, 150, 0x00ff00, 0
        );

        this.physics.add.existing(trigger, true);
        this.finish.add(trigger);
    }

    createHUD() {

        this.scoreText = this.add.text(
            20, 20,
            "Score: " + this.score,
            {
                fontSize: "22px",
                color: "#ffffff",
                fontStyle: "bold"
            }
        ).setScrollFactor(0).setDepth(100);

        this.healthText = this.add.text(
            250, 20,
            "Health: " + this.health,
            {
                fontSize: "22px",
                color: "#ffffff",
                fontStyle: "bold"
            }
        ).setScrollFactor(0).setDepth(100);

        this.levelText = this.add.text(
            560, 20,
            "Level: " + this.level + " / 3",
            {
                fontSize: "22px",
                color: "#ffffff",
                fontStyle: "bold"
            }
        ).setScrollFactor(0).setDepth(100);
    }

    update() {

        if (!this.player || this.isGameOver || this.isLevelComplete) {
            return;
        }

        const body = this.player.body;

        body.setVelocityX(0);

        // Left movement
        if (this.keys.A.isDown || this.cursors.left.isDown) {
            body.setVelocityX(-this.playerSpeed);
        }

        // Right movement
        if (this.keys.D.isDown || this.cursors.right.isDown) {
            body.setVelocityX(this.playerSpeed);
        }

        // Jump
        const onGround = body.blocked.down || body.touching.down;

        if (
            onGround &&
            (
                Phaser.Input.Keyboard.JustDown(this.keys.SPACE) ||
                Phaser.Input.Keyboard.JustDown(this.keys.W) ||
                Phaser.Input.Keyboard.JustDown(this.cursors.up)
            )
        ) {
            body.setVelocityY(-480);
        }

        // Enemy patrol
        this.enemies.children.iterate(enemy => {

            if (!enemy || !enemy.active) return;

            if (enemy.body.blocked.left) {
                enemy.direction = 1;
            }

            if (enemy.body.blocked.right) {
                enemy.direction = -1;
            }

            enemy.body.setVelocityX(
                enemy.direction * enemy.speed
            );
        });

        // Falling off the level
        if (this.player.y > 650) {
            this.damagePlayer();
        }
    }

    collectCoin(player, coin) {

        coin.destroy();

        this.score += 10;

        this.scoreText.setText(
            "Score: " + this.score
        );
    }

    hitEnemy(player, enemy) {

        if (!enemy.active) return;

        // Jump on enemy
        if (
            player.body.velocity.y > 0 &&
            player.y < enemy.y - 10
        ) {
            enemy.destroy();

            player.body.setVelocityY(-300);

            this.score += 20;

            this.scoreText.setText(
                "Score: " + this.score
            );
        }
        else {
            this.damagePlayer();
        }
    }

    hitSpike() {
        this.damagePlayer();
    }

    damagePlayer() {

        const now = this.time.now;

        if (now - this.lastDamageTime < 1000) return;

        this.lastDamageTime = now;

        this.health -= 20;

        this.healthText.setText(
            "Health: " + Math.max(0, this.health)
        );

        this.player.setFillStyle(0xff0000);

        this.time.delayedCall(300, () => {
            if (this.player && this.player.active && this.health > 0) {
                this.player.setFillStyle(0x00ffff);
            }
        });

        if (this.health <= 0) {
            this.gameOver();
        }
        else {
            this.player.body.setVelocityY(-250);
        }
    }

    completeLevel() {

        if (this.isLevelComplete || this.isGameOver) return;

        this.isLevelComplete = true;

        this.physics.pause();

        if (this.level < 3) {

            this.showMessage(
                "LEVEL " + this.level + " COMPLETED!",
                "Get ready for the next jungle level."
            );

            this.createButton(
                "NEXT LEVEL",
                400,
                390,
                () => {
                    this.scene.restart({
                        level: this.level + 1,
                        score: this.score,
                        health: this.health
                    });
                }
            );

        }
        else {

            this.showMessage(
                "YOU WIN!",
                "You completed Super Jungle Adventure!\nFinal Score: " + this.score
            );

            this.createButton(
                "PLAY AGAIN",
                400,
                390,
                () => this.scene.restart({ level: 1, score: 0, health: 100 })
            );
        }
    }

    gameOver() {

        if (this.isGameOver) return;

        this.isGameOver = true;

        this.physics.pause();

        this.showMessage(
            "GAME OVER",
            "Your adventure has ended.\nFinal Score: " + this.score
        );

        this.createButton(
            "RESTART",
            400,
            390,
            () => this.scene.restart({
                level: 1,
                score: 0,
                health: 100
            })
        );
    }

    showMessage(title, description) {

        this.add.rectangle(
            400, 300, 520, 230, 0x10152d, 0.95
        ).setScrollFactor(0).setDepth(200);

        this.add.text(
            400, 240,
            title,
            {
                fontSize: "38px",
                color: "#ffd700",
                fontStyle: "bold",
                align: "center"
            }
        ).setOrigin(0.5).setScrollFactor(0).setDepth(201);

        this.add.text(
            400, 310,
            description,
            {
                fontSize: "19px",
                color: "#ffffff",
                align: "center"
            }
        ).setOrigin(0.5).setScrollFactor(0).setDepth(201);
    }

    createButton(label, x, y, callback) {

        const button = this.add.text(
            x, y,
            label,
            {
                fontSize: "22px",
                color: "#ffffff",
                backgroundColor: "#7657ff",
                padding: { x: 25, y: 12 },
                fontStyle: "bold"
            }
        );

        button.setOrigin(0.5);
        button.setScrollFactor(0);
        button.setDepth(202);
        button.setInteractive({ useHandCursor: true });

        button.on("pointerdown", callback);

        button.on("pointerover", () => {
            button.setStyle({ backgroundColor: "#927aff" });
        });

        button.on("pointerout", () => {
            button.setStyle({ backgroundColor: "#7657ff" });
        });
    }
}

window.PlatformerTemplate = PlatformerTemplate;
