
const prepareGamePrompt = (prompt, gameType, difficulty) => {

    if (!prompt || typeof prompt !== "string") {
        throw new Error("Game prompt is required.");
    }

    const cleanPrompt = prompt.trim();

    if (cleanPrompt.length < 10) {
        throw new Error("Please enter at least 10 characters.");
    }

    if (cleanPrompt.length > 1000) {
        throw new Error("Game prompt cannot exceed 1000 characters.");
    }

    const selectedType = gameType || "2D";
    const selectedDifficulty = difficulty || "easy";

    const gamePrompt = `
You are GameForge AI, an expert 2D game designer.

Create a detailed but simple game specification.

USER GAME IDEA:
${cleanPrompt}

GAME TYPE:
${selectedType}

DIFFICULTY:
${selectedDifficulty}

GAME REQUIREMENTS:
1. Create a suitable game title.
2. Describe the game objective.
3. Define the player properties.
4. Define suitable enemies.
5. Include keyboard controls.
6. Include scoring and health mechanics.
7. Include at least three game features.
8. Keep the game compatible with Phaser.js.
9. Return structured JSON only.
10. Never return executable JavaScript code.

Create a fun and playable game concept.
`;

    return {
        originalPrompt: cleanPrompt,
        gameType: selectedType,
        difficulty: selectedDifficulty,
        enhancedPrompt: gamePrompt
    };
};

module.exports = { prepareGamePrompt };
