
class ZombieTemplate extends Phaser.Scene {

    constructor() {
        super({ key: "ZombieTemplate" });
    }

    init(data) {
        this.gameConfig = data || this.initialGameConfig || {};

        this.health = 100;
        this.score = 0;
        this.ammo = 50;
        this.wave = 1;

        this.isGameOver = false;
        this.isPaused = false;
        this.lastShot = 0;
        this.nextDamageTime = 0;
        this.waveCheckPending = false;

        this.zombieSpeed = 65;
        this.maxZombies = 13;
    }

    create() {

        // WORLD
        this.physics.world.setBounds(0, 0, 800, 600);

        // BACKGROUND
        this.add.rectangle(
            400, 300, 800, 600, 0x252b25
        );

        // CITY BUILDINGS
        for (let i = 0; i < 8; i++) {

            this.add.rectangle(
                i * 110 + 40, 100,
                65, 100, 0x424b43
            );

            this.add.rectangle(
                i * 110 + 40, 480,
                65, 100, 0x424b43
            );
        }

        // ROAD
        for (let i = 0; i < 10; i++) {
            this.add.rectangle(
                i * 90, 300,
                35, 5, 0xaaaa55
            );
        }

        // PLAYER
        this.player = this.add.circle(
            400, 300, 20, 0x00ccff
        );

        this.physics.add.existing(this.player);

        this.player.body.setCircle(20);
        this.player.body.setCollideWorldBounds(true);
        this.player.body.setAllowGravity(false);

        // GROUPS
        this.bullets = this.physics.add.group();
        this.zombies = this.physics.add.group();
        this.supplies = this.physics.add.group();

        // CONTROLS
        this.cursors = this.input.keyboard.createCursorKeys();

        this.keys = this.input.keyboard.addKeys({
            W: Phaser.Input.Keyboard.KeyCodes.W,
            A: Phaser.Input.Keyboard.KeyCodes.A,
            S: Phaser.Input.Keyboard.KeyCodes.S,
            D: Phaser.Input.Keyboard.KeyCodes.D,
            SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE,
            R: Phaser.Input.Keyboard.KeyCodes.R
        });

        // HUD
        const hudStyle = {
            fontSize: "20px",
            color: "#ffffff",
            fontStyle: "bold"
        };

        this.scoreText = this.add.text(
            20, 20, "Score: 0", hudStyle
        ).setDepth(10);

        this.healthText = this.add.text(
            20, 50, "Health: 100",
            { ...hudStyle, color: "#ff5555" }
        ).setDepth(10);

        this.ammoText = this.add.text(
            20, 80, "Ammo: 50",
            { ...hudStyle, color: "#ffff00" }
        ).setDepth(10);

        this.waveText = this.add.text(
            650, 20, "Wave: 1",
            { ...hudStyle, color: "#00ff99" }
        ).setDepth(10);

        this.statusText = this.add.text(
            400, 30,
            "SURVIVE THE ZOMBIE APOCALYPSE",
            {
                fontSize: "16px",
                color: "#ffffff",
                fontStyle: "bold"
            }
        ).setOrigin(0.5).setDepth(10);

        // COLLISIONS
        this.physics.add.overlap(
            this.bullets,
            this.zombies,
            this.hitZombie,
            null,
            this
        );

        this.physics.add.overlap(
            this.player,
            this.zombies,
            this.zombieAttack,
            null,
            this
        );

        this.physics.add.overlap(
            this.player,
            this.supplies,
            this.collectSupply,
            null,
            this
        );

        // MOUSE SHOOTING
        this.input.on("pointerdown", () => {
            this.shoot();
        });

        // INITIAL WAVE
        this.spawnWave();

        // SUPPLY TIMER
        this.supplyTimer = this.time.addEvent({
            delay: 10000,
            callback: this.spawnSupply,
            callbackScope: this,
            loop: true
        });

        // RELOAD
        this.input.keyboard.on("keydown-R", () => {
            this.reload();
        });

        // PAUSE
        this.input.keyboard.on("keydown-ESC", () => {
            this.togglePause();
        });

        // Prevent browser context menu on game
        this.input.mouse.disableContextMenu();
    }

    // ==================================
    // PLAYER MOVEMENT AND GAME UPDATE
    // ==================================

    update() {

        if (this.isGameOver || this.isPaused) return;

        if (!this.player || !this.player.body) return;

        const speed = 220;
        const body = this.player.body;

        // Reset velocity every frame
        body.setVelocity(0, 0);

        // LEFT
        if (this.keys.A.isDown || this.cursors.left.isDown) {
            body.setVelocityX(-speed);
        }

        // RIGHT
        if (this.keys.D.isDown || this.cursors.right.isDown) {
            body.setVelocityX(speed);
        }

        // UP
        if (this.keys.W.isDown || this.cursors.up.isDown) {
            body.setVelocityY(-speed);
        }

        // DOWN
        if (this.keys.S.isDown || this.cursors.down.isDown) {
            body.setVelocityY(speed);
        }

        // Normalize diagonal movement
        if (body.velocity.length() > speed) {
            body.velocity.normalize().scale(speed);
        }

        // SHOOT
        if (this.keys.SPACE.isDown) {
            this.shoot();
        }

        // ZOMBIE CHASING
        this.zombies.children.iterate(zombie => {

            if (!zombie || !zombie.active || !zombie.body) return;

            this.physics.moveToObject(
                zombie,
                this.player,
                this.zombieSpeed + this.wave * 8
            );

        });

        // REMOVE BULLETS OUTSIDE GAME AREA
        this.bullets.children.iterate(bullet => {

            if (!bullet || !bullet.active) return;

            if (
                bullet.x < -20 ||
                bullet.x > 820 ||
                bullet.y < -20 ||
                bullet.y > 620
            ) {
                bullet.destroy();
            }

        });
    }

    // ==================================
    // SHOOTING
    // ==================================

    shoot() {

        if (this.isGameOver || this.isPaused) return;

        if (this.ammo <= 0) return;

        if (this.time.now - this.lastShot < 250) return;

        this.lastShot = this.time.now;

        const pointer = this.input.activePointer;

        const angle = Phaser.Math.Angle.Between(
            this.player.x,
            this.player.y,
            pointer.worldX,
            pointer.worldY
        );

        const bullet = this.add.circle(
            this.player.x,
            this.player.y,
            6,
            0xffff00
        );

        this.physics.add.existing(bullet);

        this.bullets.add(bullet);

        bullet.body.setCircle(6);
        bullet.body.setAllowGravity(false);

        this.physics.velocityFromRotation(
            angle,
            500,
            bullet.body.velocity
        );

        this.ammo--;

        this.ammoText.setText(
            "Ammo: " + this.ammo
        );

        // Bullet lifetime
        this.time.delayedCall(1500, () => {
            if (bullet && bullet.active) {
                bullet.destroy();
            }
        });
    }

    // ==================================
    // RELOAD
    // ==================================

    reload() {

        if (this.isGameOver || this.isPaused) return;

        if (this.ammo >= 50) return;

        this.ammo = 50;

        this.ammoText.setText("Ammo: 50");

        this.showStatus("RELOADED!");
    }

    // ==================================
    // ZOMBIE WAVE SYSTEM
    // ==================================

    spawnWave() {

        if (this.isGameOver) return;

        const count = 3 + this.wave * 2;

        this.statusText.setText(
            "WAVE " + this.wave + " - SURVIVE!"
        );

        console.log(
            "Wave:", this.wave,
            "Zombies:", count
        );

        for (let i = 0; i < count; i++) {

            this.time.delayedCall(i * 250, () => {

                if (this.isGameOver) return;

                this.spawnZombie();

            });
        }
    }

    // ==================================
    // SPAWN ZOMBIE
    // ==================================

    spawnZombie() {

        if (this.isGameOver) return;

        if (this.zombies.countActive() >= this.maxZombies) return;

        const side = Phaser.Math.Between(0, 3);

        let x;
        let y;

        if (side === 0) {
            x = 20;
            y = Phaser.Math.Between(20, 580);
        }
        else if (side === 1) {
            x = 780;
            y = Phaser.Math.Between(20, 580);
        }
        else if (side === 2) {
            x = Phaser.Math.Between(20, 780);
            y = 20;
        }
        else {
            x = Phaser.Math.Between(20, 780);
            y = 580;
        }

        const zombie = this.add.circle(
            x, y, 18, 0x44aa44
        );

        this.physics.add.existing(zombie);

        zombie.body.setCircle(18);
        zombie.body.setCollideWorldBounds(true);
        zombie.body.setAllowGravity(false);

        zombie.isDead = false;

        this.zombies.add(zombie);
    }

    // ==================================
    // HIT ZOMBIE
    // ==================================

    hitZombie(bullet, zombie) {

        if (
            !bullet.active ||
            !zombie.active ||
            zombie.isDead
        ) return;

        zombie.isDead = true;

        bullet.destroy();
        zombie.destroy();

        this.score += 10;

        this.scoreText.setText(
            "Score: " + this.score
        );

        // Check if all zombies are defeated
        if (
            this.zombies.countActive() === 0 &&
            !this.waveCheckPending
        ) {

            this.waveCheckPending = true;

            this.time.delayedCall(300, () => {

                this.waveCheckPending = false;

                if (
                    !this.isGameOver &&
                    this.zombies.countActive() === 0
                ) {
                    this.nextWave();
                }

            });
        }
    }

    // ==================================
    // ZOMBIE ATTACK
    // ==================================

    zombieAttack(player, zombie) {

        if (this.isGameOver || this.isPaused) return;

        if (this.time.now < this.nextDamageTime) return;

        this.nextDamageTime = this.time.now + 1000;

        this.health -= 10;

        this.healthText.setText(
            "Health: " + Math.max(0, this.health)
        );

        // Damage effect
        this.player.setFillStyle(0xff0000);

        this.time.delayedCall(200, () => {

            if (this.player && this.player.active) {
                this.player.setFillStyle(0x00ccff);
            }

        });

        if (this.health <= 0) {
            this.gameOver();
        }
    }

    // ==================================
    // SUPPLY SYSTEM
    // ==================================

    spawnSupply() {

        if (this.isGameOver) return;

        if (this.supplies.countActive() >= 3) return;

        const supply = this.add.rectangle(
            Phaser.Math.Between(50, 750),
            Phaser.Math.Between(100, 500),
            25, 25,
            0xffff00
        );

        this.physics.add.existing(supply);

        supply.body.setAllowGravity(false);
        supply.body.setImmovable(true);

        this.supplies.add(supply);
    }

    collectSupply(player, supply) {

        if (!supply.active) return;

        supply.destroy();

        this.health = Math.min(
            100,
            this.health + 20
        );

        this.ammo += 15;

        this.healthText.setText(
            "Health: " + this.health
        );

        this.ammoText.setText(
            "Ammo: " + this.ammo
        );

        this.showStatus("SUPPLIES COLLECTED!");
    }

    // ==================================
    // STATUS MESSAGE
    // ==================================

    showStatus(message) {

        this.statusText.setText(message);

        this.time.delayedCall(1200, () => {

            if (!this.isGameOver && this.statusText.active) {
                this.statusText.setText(
                    "WAVE " + this.wave + " - SURVIVE!"
                );
            }

        });
    }

    // ==================================
    // NEXT WAVE
    // ==================================

    nextWave() {

        if (this.isGameOver) return;

        this.wave++;

        if (this.wave > 5) {
            this.victory();
            return;
        }

        this.waveText.setText(
            "Wave: " + this.wave
        );

        this.zombieSpeed += 8;

        this.maxZombies = Math.min(
            20,
            this.maxZombies + 1
        );

        this.statusText.setText(
            "GET READY FOR WAVE " + this.wave
        );

        this.time.delayedCall(1500, () => {

            if (!this.isGameOver) {
                this.spawnWave();
            }

        });
    }

    // ==================================
    // PAUSE AND RESUME
    // ==================================

    togglePause() {

        if (this.isGameOver) return;

        this.isPaused = !this.isPaused;

        if (this.isPaused) {

            this.physics.world.pause();
            this.time.paused = true;

            this.pauseOverlay = this.add.rectangle(
                400, 300, 800, 600,
                0x000000, 0.75
            ).setDepth(200);

            this.pauseText = this.add.text(
                400, 260,
                "GAME PAUSED",
                {
                    fontSize: "42px",
                    color: "#ffffff",
                    fontStyle: "bold"
                }
            ).setOrigin(0.5).setDepth(201);

            this.resumeText = this.add.text(
                400, 340,
                "PRESS ESC TO RESUME",
                {
                    fontSize: "20px",
                    color: "#00ff99"
                }
            ).setOrigin(0.5).setDepth(201);

        } else {

            this.physics.world.resume();
            this.time.paused = false;

            if (this.pauseOverlay) this.pauseOverlay.destroy();
            if (this.pauseText) this.pauseText.destroy();
            if (this.resumeText) this.resumeText.destroy();
        }
    }

    // ==================================
    // GAME OVER
    // ==================================

    gameOver() {

        if (this.isGameOver) return;

        this.isGameOver = true;

        this.physics.pause();

        if (this.supplyTimer) {
            this.supplyTimer.remove();
        }

        this.showEndScreen(
            "GAME OVER",
            "You survived until Wave " + this.wave +
            "\nFinal Score: " + this.score
        );
    }

    // ==================================
    // VICTORY
    // ==================================

    victory() {

        if (this.isGameOver) return;

        this.isGameOver = true;

        this.physics.pause();

        if (this.supplyTimer) {
            this.supplyTimer.remove();
        }

        this.showEndScreen(
            "YOU SURVIVED!",
            "You defeated all five zombie waves!" +
            "\nFinal Score: " + this.score
        );
    }

    // ==================================
    // END SCREEN
    // ==================================

    showEndScreen(title, description) {

        this.add.rectangle(
            400, 300, 800, 600,
            0x000000, 0.75
        ).setDepth(100);

        this.add.rectangle(
            400, 300, 500, 270,
            0x101426, 0.98
        ).setDepth(101);

        this.add.text(
            400, 220,
            title,
            {
                fontSize: "36px",
                color: "#00ff99",
                fontStyle: "bold"
            }
        ).setOrigin(0.5).setDepth(102);

        this.add.text(
            400, 295,
            description,
            {
                fontSize: "20px",
                color: "#ffffff",
                align: "center"
            }
        ).setOrigin(0.5).setDepth(102);

        const restart = this.add.text(
            400, 395,
            "PLAY AGAIN",
            {
                fontSize: "22px",
                color: "#ffffff",
                backgroundColor: "#16803a",
                padding: {
                    x: 20,
                    y: 12
                }
            }
        )
        .setOrigin(0.5)
        .setDepth(103)
        .setInteractive({ useHandCursor: true });

        restart.on("pointerdown", () => {
            this.scene.restart();
        });
    }
}

window.ZombieTemplate = ZombieTemplate;
