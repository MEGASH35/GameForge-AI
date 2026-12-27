
const { generateGameWithAI } = require("../services/aiService");
const { validateGeneratedCode } = require("../services/codeValidator");
const { saveGeneratedGame } = require("../services/gameFileService");

const db = require("../config/db");


// =====================================
// 1. EXTRACT SHORT GAME TITLE
// =====================================

function extractGameTitle(prompt) {

    let title = String(prompt || "").trim();

    // Remove Markdown heading symbols
    title = title.replace(/^#{1,6}\s*/, "");

    // Take only the first line
    title = title.split(/\r?\n/)[0].trim();

    // Remove common instruction words
    title = title.replace(
        /^(please\s+)?(create|make|build|develop|design)\s+/i,
        ""
    );

    // Remove articles
    title = title.replace(/^(a|an|the)\s+/i, "");

    // Remove descriptive phrases
    title = title.replace(
        /^(and\s+)?(fully playable|playable|complete|interactive|advanced|simple|basic|full)\s+/i,
        ""
    );

    // Remove dimension
    title = title.replace(/^\d+D\s+/i, "");

    // Remove additional descriptive phrases
    title = title.replace(
        /^(and\s+)?(fully playable|playable|complete|interactive)\s+/i,
        ""
    );

    // Remove Phaser instructions
    title = title.replace(
        /\s+(using|with|featuring)\s+phaser.*$/i,
        ""
    );

    // Remove gameplay instructions
    title = title.replace(
        /\s+(GAMEPLAY|OBJECTIVE|FEATURES|CONTROLS)\s*:.*/i,
        ""
    );

    // Remove ending word "game"
    title = title.replace(/\s+game\.?$/i, "");

    // Remove trailing punctuation
    title = title.replace(/[.!?:]+$/, "").trim();

    // Capitalize title words
    title = title
        .toLowerCase()
        .replace(/\b[a-z]/g, char => char.toUpperCase());

    // Limit title length
    if (title.length > 60) {

        title = title.substring(0, 60);

        const lastSpace = title.lastIndexOf(" ");

        if (lastSpace > 0) {
            title = title.substring(0, lastSpace);
        }

    }

    return title || "Untitled Game";
}


// =====================================
// 2. GENERATE GAME AND SAVE INTO MYSQL
// =====================================

const generateGame = async (req, res, next) => {

    try {

        const {
            prompt,
            gameType = "2D",
            difficulty = "medium"
        } = req.body;

        const userId = req.user.id;

        // Validate prompt
        if (
            !prompt ||
            typeof prompt !== "string" ||
            !prompt.trim()
        ) {

            return res.status(400).json({
                success: false,
                message: "Please enter a game prompt."
            });

        }

        // Validate prompt length
        if (prompt.length > 2000) {

            return res.status(400).json({
                success: false,
                message: "Prompt must not exceed 2000 characters."
            });

        }

        const cleanPrompt = prompt.trim();

        console.log("=================================");
        console.log("GAME GENERATION STARTED");
        console.log("User ID:", userId);

        // Extract short title
        const gameName = extractGameTitle(cleanPrompt);

        console.log("Game Title:", gameName);

        // Generate game using Gemini
        console.log("Generating Phaser game using Gemini AI...");

        const generatedCode = await generateGameWithAI(
            cleanPrompt,
            gameType,
            difficulty
        );

        // Validate generated code
        const validation = validateGeneratedCode(generatedCode);

        if (!validation.valid) {

            return res.status(502).json({
                success: false,
                message: "Gemini generated invalid game code.",
                errors: validation.errors
            });

        }

        console.log("Generated game code validated successfully.");

        // Save generated JavaScript file
        const savedGame = await saveGeneratedGame(generatedCode);

        console.log("Generated game saved:", savedGame.fileName);

        // Save game into MySQL
        const sql = `
            INSERT INTO games
            (
                user_id,
                game_name,
                game_prompt,
                game_type,
                game_file
            )
            VALUES (?, ?, ?, ?, ?)
        `;

        const [result] = await db.promise().execute(
            sql,
            [
                userId,
                gameName,
                cleanPrompt,
                gameType,
                savedGame.fileName
            ]
        );

        // Save game history
        const historySql = `
            INSERT INTO game_history
            (
                user_id,
                prompt,
                generated_game_id
            )
            VALUES (?, ?, ?)
        `;

        await db.promise().execute(
            historySql,
            [
                userId,
                cleanPrompt,
                result.insertId
            ]
        );

        console.log("GAME GENERATED AND SAVED SUCCESSFULLY!");
        console.log("Game ID:", result.insertId);
        console.log("=================================");

        return res.status(200).json({

            success: true,

            message: "Game generated and saved successfully!",

            game: {

                id: result.insertId,

                userId: userId,

                title: gameName,

                gameType: gameType,

                difficulty: difficulty,

                fileName: savedGame.fileName,

                scriptPath: savedGame.scriptPath

            }

        });

    } catch (error) {

        console.error("Game generation error:", error);

        next(error);

    }

};


// =====================================
// 3. GET LOGGED-IN USER'S SAVED GAMES
// =====================================

const getSavedGames = async (req, res, next) => {

    try {

        const userId = req.user.id;

        const sql = `
            SELECT
                id,
                user_id,
                game_name,
                game_prompt,
                game_type,
                game_file,
                created_at
            FROM games
            WHERE user_id = ?
            ORDER BY created_at DESC
        `;

        const [games] = await db.promise().execute(
            sql,
            [userId]
        );

        return res.status(200).json({

            success: true,

            total: games.length,

            games: games

        });

    } catch (error) {

        console.error("Get saved games error:", error);

        next(error);

    }

};


// =====================================
// 4. GET SINGLE GAME BY ID
// =====================================

const getGameById = async (req, res, next) => {

    try {

        const userId = req.user.id;

        const gameId = req.params.id;

        // Validate ID
        if (!/^\d+$/.test(gameId)) {

            return res.status(400).json({
                success: false,
                message: "Invalid game ID."
            });

        }

        const [games] = await db.promise().execute(

            `SELECT *
             FROM games
             WHERE id = ? AND user_id = ?`,

            [gameId, userId]

        );

        if (games.length === 0) {

            return res.status(404).json({

                success: false,

                message: "Game not found."

            });

        }

        return res.status(200).json({

            success: true,

            game: games[0]

        });

    } catch (error) {

        console.error("Get game error:", error);

        next(error);

    }

};


// =====================================
// 5. DELETE GAME AND ASSOCIATED HISTORY
// =====================================

const deleteGame = async (req, res, next) => {

    let connection;
    let transactionStarted = false;

    try {

        const userId = req.user.id;

        const gameId = req.params.id;

        // Validate game ID
        if (!/^\d+$/.test(gameId)) {

            return res.status(400).json({

                success: false,

                message: "Invalid game ID."

            });

        }

        connection = await db.promise().getConnection();

        // Start transaction
        await connection.beginTransaction();

        transactionStarted = true;

        // Check game ownership
        const [games] = await connection.execute(

            `SELECT id
             FROM games
             WHERE id = ? AND user_id = ?`,

            [gameId, userId]

        );

        if (games.length === 0) {

            await connection.rollback();

            transactionStarted = false;

            return res.status(404).json({

                success: false,

                message: "Game not found."

            });

        }

        // Delete associated history first
        await connection.execute(

            `DELETE FROM game_history
             WHERE generated_game_id = ?
             AND user_id = ?`,

            [gameId, userId]

        );

        // Delete game record
        await connection.execute(

            `DELETE FROM games
             WHERE id = ? AND user_id = ?`,

            [gameId, userId]

        );

        // Commit transaction
        await connection.commit();

        transactionStarted = false;

        console.log("GAME DELETED:", gameId);

        return res.status(200).json({

            success: true,

            message: "Game and its history deleted successfully!"

        });

    } catch (error) {

        if (connection && transactionStarted) {

            try {

                await connection.rollback();

            } catch (rollbackError) {

                console.error("Rollback error:", rollbackError);

            }

        }

        console.error("Delete game error:", error);

        next(error);

    } finally {

        if (connection) {

            connection.release();

        }

    }

};


// =====================================
// 6. GET GAME DASHBOARD STATISTICS
// =====================================

const getGameStats = async (req, res, next) => {

    try {

        const userId = req.user.id;

        // Total games generated
        const [totalResult] = await db.promise().execute(

            `SELECT COUNT(*) AS totalGames
             FROM games
             WHERE user_id = ?`,

            [userId]

        );

        // Games grouped by type
        const [typeResult] = await db.promise().execute(

            `SELECT game_type, COUNT(*) AS total
             FROM games
             WHERE user_id = ?
             GROUP BY game_type
             ORDER BY total DESC`,

            [userId]

        );

        // Latest generated game
        const [latestResult] = await db.promise().execute(

            `SELECT
                id,
                game_name,
                game_type,
                created_at
             FROM games
             WHERE user_id = ?
             ORDER BY created_at DESC
             LIMIT 1`,

            [userId]

        );

        return res.status(200).json({

            success: true,

            statistics: {

                totalGames: totalResult[0].totalGames,

                gameTypes: typeResult,

                latestGame: latestResult.length > 0
                    ? latestResult[0]
                    : null

            }

        });

    } catch (error) {

        console.error("Game statistics error:", error);

        next(error);

    }

};


// =====================================
// 7. EXPORT ALL FUNCTIONS
// =====================================

module.exports = {

    generateGame,

    getSavedGames,

    getGameById,

    deleteGame,

    getGameStats

};
