class GameEngine {

    constructor() {
        this.game = null;
        this.currentScene = null;
        this.gameConfig = null;
        this.isStarting = false;
        this.isDestroyed = false;
        this.resizeObserver = null;
    }

    // ========================================
    // START GAME
    // ========================================

    start(scene, gameConfig = {}) {

        if (typeof Phaser === "undefined") {
            throw new Error("Phaser.js is not loaded.");
        }

        if (!scene || typeof scene !== "function") {
            throw new Error("Generated Phaser scene is invalid.");
        }

        if (!(scene.prototype instanceof Phaser.Scene)) {
            throw new Error("Scene must extend Phaser.Scene.");
        }

        const container = document.getElementById("game-container");

        if (!container) {
            throw new Error("Game container not found.");
        }

        this.destroy();

        this.currentScene = scene;

        this.gameConfig = {
            width: gameConfig.width || 800,
            height: gameConfig.height || 600,
            backgroundColor: gameConfig.backgroundColor || "#15152b",
            title: gameConfig.title || "Generated Game"
        };

        this.isStarting = true;
        this.isDestroyed = false;

        const config = {

            type: Phaser.AUTO,

            width: this.gameConfig.width,
            height: this.gameConfig.height,

            parent: "game-container",

            backgroundColor: this.gameConfig.backgroundColor,

            transparent: false,

            antialias: true,
            pixelArt: false,
            roundPixels: true,

            // ========================================
            // MOBILE SCREEN SCALING
            // ========================================

            scale: {

                mode: Phaser.Scale.FIT,

                autoCenter: Phaser.Scale.CENTER_BOTH,

                width: this.gameConfig.width,

                height: this.gameConfig.height

            },

            // ========================================
            // INPUT CONFIGURATION
            // ========================================

            input: {

                keyboard: {
                    target: window,

                    capture: [
                        "UP", "DOWN", "LEFT", "RIGHT",
                        "W", "A", "S", "D",
                        "SPACE", "ENTER", "ESC",
                        "ONE", "TWO", "THREE",
                        "FOUR", "FIVE",
                        "R", "E", "Q",
                        "SHIFT", "CTRL"
                    ]
                },

                mouse: {
                    target: window
                },

                // Multiple simultaneous touch inputs
                activePointers: 3,

                smoothFactor: 0
            },

            // ========================================
            // PHYSICS
            // ========================================

            physics: {

                default: "arcade",

                arcade: {
                    debug: false,

                    gravity: {
                        x: 0,
                        y: 0
                    }
                }
            },

            // ========================================
            // RENDER SETTINGS
            // ========================================

            render: {

                antialias: true,
                pixelArt: false,
                roundPixels: true

            },

            scene: [scene],

            // ========================================
            // GAME CALLBACKS
            // ========================================

            callbacks: {

                postBoot: (game) => {

                    this.isStarting = false;

                    console.log("================================");
                    console.log("GAMEFORGE AI ENGINE READY");
                    console.log("================================");

                    console.log("Game:", this.gameConfig.title);
                    console.log("Canvas:", game.canvas);

                    if (game.canvas) {

                        game.canvas.setAttribute("tabindex", "0");

                        game.canvas.style.outline = "none";
                        game.canvas.style.display = "block";
                        game.canvas.style.touchAction = "none";
                        game.canvas.style.userSelect = "none";

                        game.canvas.addEventListener(
                            "pointerdown",
                            () => {

                                if (!this.isDestroyed) {
                                    game.canvas.focus();
                                }

                            }
                        );

                        game.canvas.addEventListener(
                            "contextmenu",
                            (event) => {
                                event.preventDefault();
                            }
                        );
                    }

                    // Observe container size changes
                    if (typeof ResizeObserver !== "undefined") {

                        this.resizeObserver = new ResizeObserver(() => {

                            if (
                                this.game &&
                                !this.isDestroyed &&
                                this.game.scale
                            ) {
                                this.game.scale.refresh();
                            }

                        });

                        this.resizeObserver.observe(container);
                    }

                    // Initial scale refresh
                    game.scale.refresh();

                    console.log("Mobile scaling enabled.");
                    console.log("Touch input enabled.");
                }
            }
        };

        try {

            console.log("Starting game:", this.gameConfig.title);

            this.game = new Phaser.Game(config);

            return this.game;

        } catch (error) {

            this.isStarting = false;

            this.destroy();

            console.error(
                "Phaser initialization error:",
                error
            );

            throw error;
        }
    }

    // ========================================
    // RESTART GAME
    // ========================================

    restart() {

        if (!this.game || !this.currentScene) {

            console.error("No active game to restart.");

            return;
        }

        try {

            const scenes = this.game.scene.getScenes(false);

            if (!scenes || scenes.length === 0) {

                console.error("Generated scene could not be found.");

                return;
            }

            const activeScene = scenes[0];

            console.log(
                "Restarting:",
                activeScene.scene.key
            );

            activeScene.scene.restart();

            console.log("Game restarted successfully.");

        } catch (error) {

            console.error("Restart failed:", error);

        }
    }

    // ========================================
    // STOP GAME
    // ========================================

    stop() {

        if (!this.game) {
            return;
        }

        try {

            this.game.scene.scenes.forEach(scene => {

                if (scene.scene.isActive()) {
                    scene.scene.stop();
                }

            });

            console.log("Game stopped.");

        } catch (error) {

            console.error("Stop failed:", error);

        }
    }

    // ========================================
    // DESTROY GAME
    // ========================================

    destroy() {

        this.isDestroyed = true;

        if (this.resizeObserver) {

            this.resizeObserver.disconnect();

            this.resizeObserver = null;
        }

        if (this.game) {

            console.log("Destroying Phaser game...");

            try {

                this.game.destroy(true);

            } catch (error) {

                console.error(
                    "Game destruction error:",
                    error
                );

            }

            this.game = null;
        }

        const container = document.getElementById("game-container");

        if (container) {
            container.innerHTML = "";
        }

        this.currentScene = null;
        this.gameConfig = null;
        this.isStarting = false;

        console.log("Game engine cleanup completed.");
    }

}

// ========================================
// EXPOSE GAME ENGINE
// ========================================

window.GameEngine = GameEngine;

console.log("GameEngine loaded successfully.");
