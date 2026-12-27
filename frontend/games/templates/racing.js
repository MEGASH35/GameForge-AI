
class RacingTemplate extends Phaser.Scene {

    constructor() {
        super({ key: "RacingTemplate" });

        this.score = 0;
        this.health = 100;
        this.speed = 0;
        this.maxSpeed = 500;
        this.nitro = 100;

        this.gameStarted = false;
        this.gameOver = false;
        this.isPaused = false;
        this.lastHit = 0;

        this.roadLines = [];
    }

    init(data) {
        this.gameConfig = data || this.initialGameConfig || {};
    }

    create() {
        this.showStartMenu();
    }

    // ==========================================
    // START MENU
    // ==========================================

    showStartMenu() {

        this.gameStarted = false;
        this.gameOver = false;

        this.cameras.main.setBackgroundColor("#07111f");

        this.add.rectangle(400, 300, 800, 600, 0x07111f);

        this.add.text(400, 120, "NEON RACER", {
            fontSize: "60px",
            fontStyle: "bold",
            color: "#00eaff"
        }).setOrigin(0.5);

        this.add.text(400, 190, "ULTIMATE HIGHWAY CHALLENGE", {
            fontSize: "20px",
            color: "#ffffff"
        }).setOrigin(0.5);

        this.add.text(400, 270,
            "DODGE TRAFFIC • COLLECT COINS • SURVIVE!",
            {
                fontSize: "17px",
                color: "#facc15"
            }
        ).setOrigin(0.5);

        this.add.text(400, 345,
            "CONTROLS\n\nA / LEFT  - Move Left\nD / RIGHT - Move Right\nW / UP - Accelerate\nSPACE - Nitro",
            {
                fontSize: "19px",
                color: "#cbd5e1",
                align: "center",
                lineSpacing: 8
            }
        ).setOrigin(0.5);

        const startButton = this.add.text(
            400, 500, "START RACE",
            {
                fontSize: "30px",
                fontStyle: "bold",
                color: "#07111f",
                backgroundColor: "#00eaff",
                padding: { x: 35, y: 15 }
            }
        )
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

        startButton.on("pointerover", () => {
            startButton.setScale(1.08);
        });

        startButton.on("pointerout", () => {
            startButton.setScale(1);
        });

        startButton.on("pointerdown", () => {
            this.startCountdown();
        });
    }

    // ==========================================
    // COUNTDOWN
    // ==========================================

    startCountdown() {

        this.children.removeAll();

        let count = 3;

        const countdownText = this.add.text(400, 280, "3", {
            fontSize: "110px",
            fontStyle: "bold",
            color: "#00eaff"
        }).setOrigin(0.5);

        this.time.addEvent({
            delay: 1000,
            repeat: 3,

            callback: () => {

                count--;

                if (count > 0) {
                    countdownText.setText(count.toString());
                }
                else if (count === 0) {
                    countdownText.setText("GO!");
                }
                else {
                    this.startRace();
                }
            }
        });
    }

    // ==========================================
    // START RACE
    // ==========================================

    startRace() {

        this.children.removeAll();

        this.score = 0;
        this.health = 100;
        this.speed = 0;
        this.nitro = 100;

        this.gameStarted = true;
        this.gameOver = false;
        this.isPaused = false;
        this.lastHit = 0;

        this.createRoad();
        this.createPlayer();
        this.createTraffic();
        this.createCoins();
        this.createHUD();
        this.createControls();

        this.physics.add.overlap(
            this.player,
            this.trafficGroup,
            this.hitTraffic,
            null,
            this
        );

        this.physics.add.overlap(
            this.player,
            this.coinsGroup,
            this.collectCoin,
            null,
            this
        );

        this.trafficTimer = this.time.addEvent({
            delay: 1400,
            callback: this.spawnTraffic,
            callbackScope: this,
            loop: true
        });

        this.coinTimer = this.time.addEvent({
            delay: 2200,
            callback: this.spawnCoin,
            callbackScope: this,
            loop: true
        });

        this.createPauseButton();
    }

    // ==========================================
    // ROAD
    // ==========================================

    createRoad() {

        this.add.rectangle(
            400, 300, 800, 600, 0x14532d
        );

        this.add.rectangle(
            400, 300, 460, 600, 0x252525
        );

        this.add.rectangle(
            170, 300, 8, 600, 0xffffff
        );

        this.add.rectangle(
            630, 300, 8, 600, 0xffffff
        );

        this.roadLines = [];

        for (let y = -30; y < 650; y += 120) {

            const leftLine = this.add.rectangle(
                325, y, 8, 55, 0xffffff
            );

            const rightLine = this.add.rectangle(
                475, y, 8, 55, 0xffffff
            );

            this.roadLines.push(leftLine);
            this.roadLines.push(rightLine);
        }
    }

    // ==========================================
    // PLAYER CAR
    // ==========================================

    createPlayer() {

        this.player = this.add.container(400, 490);

        const carBody = this.add.rectangle(
            0, 0, 45, 75, 0x00aaff
        );

        const windshield = this.add.rectangle(
            0, -12, 30, 22, 0x111827
        );

        const frontLightLeft = this.add.rectangle(
            -14, -34, 8, 6, 0xffff00
        );

        const frontLightRight = this.add.rectangle(
            14, -34, 8, 6, 0xffff00
        );

        const backLightLeft = this.add.rectangle(
            -14, 34, 8, 6, 0xff0000
        );

        const backLightRight = this.add.rectangle(
            14, 34, 8, 6, 0xff0000
        );

        this.player.add([
            carBody,
            windshield,
            frontLightLeft,
            frontLightRight,
            backLightLeft,
            backLightRight
        ]);

        this.physics.add.existing(this.player);

        this.player.body.setSize(45, 75);
        this.player.body.setCollideWorldBounds(true);

        this.player.body.setBoundsRectangle(
            new Phaser.Geom.Rectangle(170, 0, 460, 600)
        );
    }

    // ==========================================
    // TRAFFIC
    // ==========================================

    createTraffic() {
        this.trafficGroup = this.physics.add.group();
    }

    spawnTraffic() {

        if (!this.gameStarted || this.gameOver || this.isPaused) {
            return;
        }

        const lanes = [230, 310, 490, 570];

        const lane = Phaser.Utils.Array.GetRandom(lanes);

        const colors = [
            0xff3333,
            0xffaa00,
            0x9933ff,
            0xffffff,
            0x22cc66
        ];

        const car = this.add.container(lane, -80);

        const body = this.add.rectangle(
            0, 0, 45, 75,
            Phaser.Utils.Array.GetRandom(colors)
        );

        const glass = this.add.rectangle(
            0, -12, 30, 20, 0x111827
        );

        car.add([body, glass]);

        this.physics.add.existing(car);

        car.body.setSize(45, 75);

        car.body.setVelocityY(220 + this.speed * 0.3);

        this.trafficGroup.add(car);
    }

    // ==========================================
    // COINS
    // ==========================================

    createCoins() {
        this.coinsGroup = this.physics.add.group();
    }

    spawnCoin() {

        if (!this.gameStarted || this.gameOver || this.isPaused) {
            return;
        }

        const lanes = [230, 310, 490, 570];

        const lane = Phaser.Utils.Array.GetRandom(lanes);

        const coin = this.add.circle(
            lane, -30, 13, 0xffd700
        );

        this.physics.add.existing(coin);

        coin.body.setCircle(13);
        coin.body.setVelocityY(230 + this.speed * 0.3);

        this.coinsGroup.add(coin);
    }

    // ==========================================
    // HUD
    // ==========================================

    createHUD() {

        this.scoreText = this.add.text(
            20, 15, "SCORE: 0",
            {
                fontSize: "20px",
                fontStyle: "bold",
                color: "#ffffff"
            }
        );

        this.speedText = this.add.text(
            20, 45, "SPEED: 0",
            {
                fontSize: "17px",
                color: "#00eaff"
            }
        );

        this.healthText = this.add.text(
            650, 15, "HEALTH: 100",
            {
                fontSize: "17px",
                color: "#22ff77"
            }
        );

        this.nitroText = this.add.text(
            650, 45, "NITRO: 100",
            {
                fontSize: "17px",
                color: "#ffaa00"
            }
        );
    }

    // ==========================================
    // CONTROLS
    // ==========================================

    createControls() {

        this.keys = this.input.keyboard.addKeys(
            "W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE"
        );
    }

    // ==========================================
    // PAUSE BUTTON
    // ==========================================

    createPauseButton() {

        this.pauseButton = this.add.text(
            400, 15, "PAUSE",
            {
                fontSize: "16px",
                color: "#ffffff",
                backgroundColor: "#334155",
                padding: { x: 15, y: 8 }
            }
        )
        .setOrigin(0.5, 0)
        .setInteractive({ useHandCursor: true })
        .setDepth(5);

        this.pauseButton.on("pointerdown", () => {
            this.togglePause();
        });
    }

    togglePause() {

        if (this.gameOver) return;

        if (!this.isPaused) {

            this.isPaused = true;

            this.physics.world.pause();
            this.time.paused = true;

            this.pauseOverlay = this.add.container(400, 300);

            const background = this.add.rectangle(
                0, 0, 800, 600, 0x000000, 0.8
            );

            const title = this.add.text(
                0, -70, "GAME PAUSED",
                {
                    fontSize: "45px",
                    color: "#00eaff",
                    fontStyle: "bold"
                }
            ).setOrigin(0.5);

            const resume = this.add.text(
                0, 30, "RESUME",
                {
                    fontSize: "25px",
                    color: "#07111f",
                    backgroundColor: "#00eaff",
                    padding: { x: 25, y: 12 }
                }
            )
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

            resume.on("pointerdown", () => {
                this.isPaused = false;
                this.physics.world.resume();
                this.time.paused = false;
                this.pauseOverlay.destroy();
            });

            this.pauseOverlay.add([
                background,
                title,
                resume
            ]);

            this.pauseOverlay.setDepth(20);

        } else {

            this.isPaused = false;
            this.physics.world.resume();
            this.time.paused = false;

            if (this.pauseOverlay) {
                this.pauseOverlay.destroy();
            }
        }
    }

    // ==========================================
    // COLLISION WITH TRAFFIC
    // ==========================================

    hitTraffic(player, car) {

        if (this.gameOver || this.isPaused) return;

        if (this.time.now - this.lastHit < 1000) return;

        this.lastHit = this.time.now;

        car.destroy();

        this.health -= 20;

        this.cameras.main.shake(200, 0.01);

        this.player.setAlpha(0.5);

        this.time.delayedCall(250, () => {

            if (this.player && this.player.active) {
                this.player.setAlpha(1);
            }

        });

        if (this.health <= 0) {
            this.health = 0;
            this.endGame();
        }
    }

    // ==========================================
    // COLLECT COINS
    // ==========================================

    collectCoin(player, coin) {

        if (!coin.active) return;

        coin.destroy();

        this.score += 10;

        this.nitro = Math.min(
            100,
            this.nitro + 5
        );
    }

    // ==========================================
    // UPDATE
    // ==========================================

    update(time, delta) {

        if (!this.gameStarted || this.gameOver || this.isPaused) {
            return;
        }

        const dt = delta / 1000;

        // Acceleration
        if (this.keys.W.isDown || this.keys.UP.isDown) {
            this.speed += 250 * dt;
        } else {
            this.speed -= 100 * dt;
        }

        this.speed = Phaser.Math.Clamp(
            this.speed,
            0,
            this.maxSpeed
        );

        // Nitro
        if (this.keys.SPACE.isDown && this.nitro > 0) {

            this.speed = Math.min(
                this.speed + 350 * dt,
                750
            );

            this.nitro -= 30 * dt;

        } else {

            this.nitro = Math.min(
                100,
                this.nitro + 8 * dt
            );
        }

        // Steering
        const steeringSpeed = 350;

        if (this.keys.A.isDown || this.keys.LEFT.isDown) {
            this.player.x -= steeringSpeed * dt;
        }

        if (this.keys.D.isDown || this.keys.RIGHT.isDown) {
            this.player.x += steeringSpeed * dt;
        }

        this.player.x = Phaser.Math.Clamp(
            this.player.x,
            195,
            605
        );

        // Road animation
        this.roadLines.forEach(line => {

            line.y += (200 + this.speed * 0.4) * dt;

            if (line.y > 650) {
                line.y = -50;
            }
        });

        // Traffic movement
        this.trafficGroup.children.iterate(car => {

            if (!car || !car.active) return;

            car.body.setVelocityY(
                220 + this.speed * 0.3
            );

            if (car.y > 680) {
                car.destroy();
                this.score += 2;
            }
        });

        // Coin movement
        this.coinsGroup.children.iterate(coin => {

            if (!coin || !coin.active) return;

            coin.body.setVelocityY(
                230 + this.speed * 0.3
            );

            if (coin.y > 650) {
                coin.destroy();
            }
        });

        // HUD
        this.scoreText.setText(
            "SCORE: " + this.score
        );

        this.speedText.setText(
            "SPEED: " + Math.floor(this.speed)
        );

        this.healthText.setText(
            "HEALTH: " + this.health
        );

        this.nitroText.setText(
            "NITRO: " + Math.floor(this.nitro)
        );

        if (this.health <= 0) {
            this.endGame();
        }
    }

    // ==========================================
    // GAME OVER
    // ==========================================

    endGame() {

        if (this.gameOver) return;

        this.gameOver = true;
        this.gameStarted = false;

        this.physics.world.pause();

        if (this.trafficTimer) {
            this.trafficTimer.remove();
        }

        if (this.coinTimer) {
            this.coinTimer.remove();
        }

        this.add.rectangle(
            400, 300, 800, 600, 0x000000, 0.8
        ).setDepth(10);

        this.add.text(
            400, 200, "RACE OVER",
            {
                fontSize: "55px",
                fontStyle: "bold",
                color: "#ff3333"
            }
        ).setOrigin(0.5).setDepth(11);

        this.add.text(
            400, 280,
            "FINAL SCORE: " + this.score,
            {
                fontSize: "28px",
                color: "#ffffff"
            }
        ).setOrigin(0.5).setDepth(11);

        const restartButton = this.add.text(
            400, 370, "RESTART RACE",
            {
                fontSize: "25px",
                color: "#07111f",
                backgroundColor: "#00eaff",
                padding: { x: 25, y: 12 }
            }
        )
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .setDepth(11);

        restartButton.on("pointerdown", () => {
            this.scene.restart();
        });

        const menuButton = this.add.text(
            400, 450, "MAIN MENU",
            {
                fontSize: "22px",
                color: "#ffffff",
                backgroundColor: "#334155",
                padding: { x: 25, y: 12 }
            }
        )
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .setDepth(11);

        menuButton.on("pointerdown", () => {
            this.scene.restart();
        });
    }
}

// ==========================================
// EXPORT TEMPLATE
// ==========================================

window.RacingTemplate = RacingTemplate;

console.log("RacingTemplate loaded successfully!");
