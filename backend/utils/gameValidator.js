
const { GAME_TYPES, DIFFICULTIES } = require("./gameConstants");

const validateGameSpecification = (game) => {
    const errors = [];

    if (!game || typeof game !== "object" || Array.isArray(game)) {
        return {
            valid: false,
            errors: ["Invalid game specification"]
        };
    }

    if (typeof game.title !== "string" || !game.title.trim()) {
        errors.push("Game title is required");
    }

    if (typeof game.description !== "string" || !game.description.trim()) {
        errors.push("Game description is required");
    }

    if (!GAME_TYPES.includes(game.gameType)) {
        errors.push("Invalid game type");
    }

    if (!DIFFICULTIES.includes(game.difficulty)) {
        errors.push("Invalid difficulty");
    }

    if (!game.player || typeof game.player !== "object") {
        errors.push("Player information is required");
    } else {
        if (typeof game.player.name !== "string") {
            errors.push("Invalid player name");
        }

        if (!Number.isInteger(game.player.health) || game.player.health < 1) {
            errors.push("Invalid player health");
        }

        if (typeof game.player.speed !== "number" || game.player.speed <= 0) {
            errors.push("Invalid player speed");
        }
    }

    if (!Array.isArray(game.enemies) || game.enemies.length > 10) {
        errors.push("Invalid enemies list");
    }

    if (!Array.isArray(game.features) || game.features.length > 10) {
        errors.push("Invalid features list");
    }

    if (
        !game.controls ||
        typeof game.controls !== "object" ||
        Array.isArray(game.controls) ||
        !["up", "down", "left", "right"].every(
            key => typeof game.controls[key] === "string"
        )
    ) {
        errors.push("Invalid controls");
    }

    return {
        valid: errors.length === 0,
        errors
    };
};

module.exports = { validateGameSpecification };
