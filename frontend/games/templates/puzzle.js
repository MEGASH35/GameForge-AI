
class PuzzleTemplate extends Phaser.Scene {

    constructor() {
        super({ key: "PuzzleTemplate" });

        this.score = 0;
        this.moves = 0;
        this.selectedTiles = [];
        this.gridSize = 4;
        this.tileSize = 90;
        this.colors = [
            0xff4444,
            0x44aaff,
            0x44dd88,
            0xffcc33
        ];
    }

    init(gameConfig) {
        this.gameConfig = gameConfig;
        this.score = 0;
        this.moves = 0;
        this.selectedTiles = [];
    }

    create() {

        // Background
        this.add.rectangle(
            400, 300, 800, 600, 0x15152b
        );

        // Title
        this.add.text(
            400, 35,
            this.gameConfig.title || "Color Match Puzzle",
            {
                fontSize: "28px",
                color: "#ffffff"
            }
        ).setOrigin(0.5);

        // Score
        this.scoreText = this.add.text(
            30, 80,
            "Score: 0",
            {
                fontSize: "22px",
                color: "#00ffff"
            }
        );

        // Moves
        this.movesText = this.add.text(
            600, 80,
            "Moves: 0",
            {
                fontSize: "22px",
                color: "#ffffff"
            }
        );

        this.createGrid();

        this.messageText = this.add.text(
            400, 540,
            "Select two matching colors!",
            {
                fontSize: "20px",
                color: "#ffff00"
            }
        ).setOrigin(0.5);
    }

    createGrid() {

        this.tiles = [];

        const startX = 220;
        const startY = 140;

        for (let row = 0; row < this.gridSize; row++) {

            this.tiles[row] = [];

            for (let col = 0; col < this.gridSize; col++) {

                const color = Phaser.Utils.Array.GetRandom(
                    this.colors
                );

                const x = startX + col * this.tileSize;
                const y = startY + row * this.tileSize;

                const tile = this.add.rectangle(
                    x, y,
                    75, 75,
                    color
                );

                tile.setStrokeStyle(3, 0xffffff);
                tile.setInteractive();

                tile.row = row;
                tile.col = col;
                tile.colorValue = color;

                tile.on("pointerdown", () => {
                    this.selectTile(tile);
                });

                this.tiles[row][col] = tile;
            }
        }
    }

    selectTile(tile) {

        if (this.selectedTiles.includes(tile)) {
            return;
        }

        if (this.selectedTiles.length >= 2) {
            return;
        }

        tile.setStrokeStyle(5, 0xffff00);

        this.selectedTiles.push(tile);

        if (this.selectedTiles.length === 2) {

            this.moves++;

            this.movesText.setText(
                "Moves: " + this.moves
            );

            this.time.delayedCall(400, () => {
                this.checkMatch();
            });
        }
    }

    checkMatch() {

        const [first, second] = this.selectedTiles;

        if (first.colorValue === second.colorValue) {

            // Match found
            first.setFillStyle(0x222222);
            second.setFillStyle(0x222222);

            first.disableInteractive();
            second.disableInteractive();

            this.score += 20;

            this.scoreText.setText(
                "Score: " + this.score
            );

            this.messageText.setText(
                "Great match!"
            );

        } else {

            // No match
            first.setStrokeStyle(3, 0xffffff);
            second.setStrokeStyle(3, 0xffffff);

            this.messageText.setText(
                "Not a match! Try again."
            );
        }

        this.selectedTiles = [];

        this.checkWin();
    }

    checkWin() {

        let matched = 0;

        this.tiles.forEach(row => {
            row.forEach(tile => {
                if (!tile.input.enabled) {
                    matched++;
                }
            });
        });

        if (matched === this.gridSize * this.gridSize) {

            this.messageText.setText(
                "YOU WIN! Final Score: " + this.score
            );

            this.add.text(
                400, 590,
                "Congratulations!",
                {
                    fontSize: "26px",
                    color: "#00ff88"
                }
            ).setOrigin(0.5);

        }
    }
}

window.PuzzleTemplate = PuzzleTemplate;
