
const { GAME_SETTINGS } = require("../utils/gameConstants");

const generateGameConfig = (game, originalPrompt = "") => {

    // Safely read original prompt
    const prompt = String(originalPrompt).toLowerCase();

    // AI generated information
    const gameText = [
        game.title || "",
        game.description || "",
        ...(Array.isArray(game.features) ? game.features : [])
    ].join(" ").toLowerCase();

    const gameType = String(game.gameType || "").toLowerCase();

    let template = "platformer";

    // =====================================
    // 1. RACING GAME
    // =====================================

    if (
        /\b(racing|race car|car racing|formula|drifting|motorcycle racing|nitro|sports car|driving|traffic)\b/.test(prompt)
    ) {
        template = "racing";
    }

    // =====================================
    // 2. CHESS GAME
    // =====================================

    else if (
        /\b(chess|checkmate|chessboard|king|queen|bishop|knight|rook|pawn)\b/.test(prompt)
    ) {
        template = "chess";
    }

    // =====================================
    // 3. ZOMBIE GAME
    // =====================================

    else if (
        /\b(zombie|undead|apocalypse|infected|survival horror)\b/.test(prompt)
    ) {
        template = "zombie";
    }

    // =====================================
    // 4. FIGHTING GAME
    // =====================================

    else if (
        /\b(fighting|fighting game|fight|boxing|wrestling|punch|kicks|combat|fighter|martial arts|stickman fight)\b/.test(prompt)
    ) {
        template = "fighting";
    }

    // =====================================
    // 5. SHOOTER GAME
    // =====================================

    else if (
        /\b(space shooter|spaceship|galaxy defender|laser|alien spaceship|space battle|shooting game|shooter|shoot enemies)\b/.test(prompt)
    ) {
        template = "shooter";
    }

    // =====================================
    // 6. PUZZLE GAME
    // =====================================

    else if (
        /\b(puzzle|match.?3|match three|matching game|matching pairs|connect|connecting|brain teaser|sudoku|logic game|sliding puzzle|memory matching|picture matching)\b/.test(prompt)
    ) {
        template = "puzzle";
    }

    // =====================================
    // 7. ADVENTURE GAME
    // =====================================

    else if (
        /\b(adventure|exploration|treasure hunt|quest|explore|island adventure|fantasy adventure|jungle)\b/.test(prompt)
    ) {
        template = "adventure";
    }

    // =====================================
    // 8. SPORTS GAME
    // =====================================

    else if (
        /\b(football|soccer|basketball|cricket|tennis|volleyball|sports game|scoring goals)\b/.test(prompt)
    ) {
        template = "sports";
    }

    // =====================================
    // 9. FALLBACK TO AI INFORMATION
    // =====================================

    else {

        const supportedTypes = [
            "racing",
            "chess",
            "zombie",
            "fighting",
            "shooter",
            "puzzle",
            "adventure",
            "sports",
            "platformer"
        ];

        if (supportedTypes.includes(gameType)) {
            template = gameType;
        }

        else if (/\b(chess|checkmate|chessboard)\b/.test(gameText)) {
            template = "chess";
        }

        else if (/\b(fighting|boxing|combat|punch|wrestling)\b/.test(gameText)) {
            template = "fighting";
        }

        else if (/\b(zombie|undead|infected)\b/.test(gameText)) {
            template = "zombie";
        }

        else if (/\b(racing|race car|driving)\b/.test(gameText)) {
            template = "racing";
        }

        else if (/\b(shooter|shooting|spaceship|laser)\b/.test(gameText)) {
            template = "shooter";
        }

        else if (/\b(puzzle|matching|sudoku|brain teaser)\b/.test(gameText)) {
            template = "puzzle";
        }

        else if (/\b(adventure|exploration|treasure)\b/.test(gameText)) {
            template = "adventure";
        }

        else if (/\b(football|soccer|basketball|cricket|tennis)\b/.test(gameText)) {
            template = "sports";
        }

    }

    // =====================================
    // DEBUG INFORMATION
    // =====================================

    console.log("--------------------------------");
    console.log("Original Prompt:", originalPrompt);
    console.log("AI Game Type:", game.gameType);
    console.log("Selected Template:", template);
    console.log("--------------------------------");

   // =====================================
    // RETURN GAME CONFIGURATION
    // =====================================

    return {

        title: game.title,
        description: game.description,

        engine: "Phaser",

        template: template,

        settings: {

            width: GAME_SETTINGS.WIDTH,
            height: GAME_SETTINGS.HEIGHT,
            backgroundColor: GAME_SETTINGS.BACKGROUND_COLOR,

            // Responsive screen scaling
            scale: {
                mode: "FIT",
                autoCenter: "CENTER_BOTH"
            }

        },

        // =====================================
        // DESKTOP AND MOBILE CONTROLS
        // =====================================

        controls: {

            desktop: {
                enabled: true,
                movement: ["W", "A", "S", "D", "ARROW_KEYS"],
                jump: "SPACE",
                interact: "E",
                restart: "R"
            },

            mobile: {
                enabled: true,
                virtualJoystick: true,
                buttons: [
                    "LEFT",
                    "RIGHT",
                    "UP",
                    "DOWN",
                    "JUMP",
                    "ATTACK",
                    "SHOOT",
                    "INTERACT"
                ],
                multiTouch: true
            }

        },

        mobileControls: {
            enabled: true,
            autoDetect: true,
            touchInput: true,
            preventPageScroll: true
        },

        player: game.player,
        enemies: game.enemies,
        features: game.features,
        difficulty: game.difficulty

    };

};

module.exports = { generateGameConfig };
