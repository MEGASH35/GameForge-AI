
const ALLOWED_GAME_TYPES = [
    "2D",
    "platformer",
    "puzzle",
    "action",
    "adventure"
];

const ALLOWED_DIFFICULTIES = [
    "easy",
    "medium",
    "hard"
];

const ALLOWED_CONTROLS = [
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Space",
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD"
];

const isValidText = (value, maxLength = 100) => {
    return (
        typeof value === "string" &&
        value.trim().length > 0 &&
        value.length <= maxLength
    );
};

const isValidNumber = (value, min, max) => {
    return (
        typeof value === "number" &&
        Number.isFinite(value) &&
        value >= min &&
        value <= max
    );
};

const validateGameSpecification = (game) => {

    const errors = [];

    if (!game || typeof game !== "object" || Array.isArray(game)) {
        return {
            valid: false,
            errors: ["Game specification must be an object."]
        };
    }

    // Validate title
    if (!isValidText(game.title, 60)) {
        errors.push("Invalid game title.");
    }

    // Validate description
    if (!isValidText(game.description, 500)) {
        errors.push("Invalid game description.");
    }

    // Validate game type
    if (!ALLOWED_GAME_TYPES.includes(game.gameType)) {
        errors.push("Unsupported game type.");
    }

    // Validate difficulty
    if (!ALLOWED_DIFFICULTIES.includes(game.difficulty)) {
        errors.push("Invalid difficulty level.");
    }

    // Validate player
    if (!game.player || typeof game.player !== "object") {
        errors.push("Player information is missing.");
    } else {
        if (!isValidText(game.player.name, 30)) {
            errors.push("Invalid player name.");
        }

        if (!isValidNumber(game.player.health, 1, 1000)) {
            errors.push("Player health must be between 1 and 1000.");
        }

        if (!isValidNumber(game.player.speed, 1, 20)) {
            errors.push("Player speed must be between 1 and 20.");
        }
    }

    // Validate enemies
    if (!Array.isArray(game.enemies) || game.enemies.length > 10) {
        errors.push("Enemies must be an array with at most 10 items.");
    } else {
        game.enemies.forEach((enemy, index) => {

            if (!enemy || typeof enemy !== "object") {
                errors.push(`Enemy ${index + 1} is invalid.`);
                return;
            }

            if (!isValidText(enemy.name, 30)) {
                errors.push(`Enemy ${index + 1} has an invalid name.`);
            }

            if (!isValidNumber(enemy.health, 1, 1000)) {
                errors.push(`Enemy ${index + 1} has invalid health.`);
            }

            if (!isValidNumber(enemy.speed, 0, 20)) {
                errors.push(`Enemy ${index + 1} has invalid speed.`);
            }
        });
    }

    // Validate features
    if (!Array.isArray(game.features) || game.features.length > 10) {
        errors.push("Features must be an array with at most 10 items.");
    } else {
        game.features.forEach((feature) => {
            if (!isValidText(feature, 100)) {
                errors.push("Invalid game feature.");
            }
        });
    }

    // Validate controls
    if (!game.controls || typeof game.controls !== "object") {
        errors.push("Game controls are missing.");
    } else {
        ["up", "down", "left", "right"].forEach((control) => {
            if (!ALLOWED_CONTROLS.includes(game.controls[control])) {
                errors.push(`Invalid ${control} control.`);
            }
        });
    }

    return {
        valid: errors.length === 0,
        errors
    };
};

module.exports = {
    validateGameSpecification
};
