
const fs = require("fs/promises");
const path = require("path");
const { randomUUID } = require("crypto");

const GENERATED_GAMES_DIR = path.resolve(
    __dirname,
    "../../frontend/generated-games"
);

const saveGeneratedGame = async (generatedCode) => {

    // 1. Validate input
    if (
        typeof generatedCode !== "string" ||
        !generatedCode.trim()
    ) {
        throw new Error("Cannot save empty game code.");
    }

    // 2. Check file size
    if (Buffer.byteLength(generatedCode, "utf8") > 100000) {
        throw new Error("Generated game code is too large.");
    }

    // 3. Generate unique ID
    const gameId = randomUUID();

    const fileName = `game-${gameId}.js`;

    // 4. Create generated-games directory
    await fs.mkdir(GENERATED_GAMES_DIR, {
        recursive: true
    });

    // 5. Generate complete file path
    const filePath = path.join(
        GENERATED_GAMES_DIR,
        fileName
    );

    // 6. Save JavaScript file
    await fs.writeFile(
        filePath,
        generatedCode,
        {
            encoding: "utf8",
            flag: "wx"
        }
    );

    // 7. Return generated game details
    console.log("Generated game saved:", fileName);

    return {
        id: gameId,
        fileName,
        filePath,
        scriptPath: `/generated-games/${fileName}`
    };
};

module.exports = {
    saveGeneratedGame
};
