
class Game {
    constructor({
        id = null,
        title = "Untitled Game",
        prompt,
        gameType = "2D",
        difficulty = "easy",
        player = {},
        enemies = [],
        features = [],
        controls = {},
        status = "created"
    }) {
        this.id = id;
        this.title = title;
        this.prompt = prompt;
        this.gameType = gameType;
        this.difficulty = difficulty;

        this.player = {
            name: player.name || "Player",
            health: player.health ?? 100,
            speed: player.speed ?? 5
        };

        this.enemies = enemies;
        this.features = features;

        this.controls = {
            up: controls.up || "ArrowUp",
            down: controls.down || "ArrowDown",
            left: controls.left || "ArrowLeft",
            right: controls.right || "ArrowRight"
        };

        this.status = status;
        this.createdAt = new Date();
    }
}

module.exports = Game;
