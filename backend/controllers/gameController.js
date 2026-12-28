
const { generateGameWithAI } = require("../services/aiService");
const { validateGeneratedCode } = require("../services/codeValidator");
const { saveGeneratedGame } = require("../services/gameFileService");
const db = require("../config/db");


// =====================================
// 1. EXTRACT SHORT GAME TITLE
// =====================================

function extractGameTitle(prompt) {

    let title = String(prompt || "").trim();

    title = title.replace(/^#{1,6}\s*/, "");
    title = title.split(/\r?\n/)[0].trim();

    title = title.replace(
        /^(please\s+)?(create|make|build|develop|design)\s+/i,
        ""
    );

    title = title.replace(/^(a|an|the)\s+/i, "");

    title = title.replace(
        /^(and\s+)?(fully playable|playable|complete|interactive|advanced|simple|basic|full)\s+/i,
        ""
    );

    title = title.replace(/^\d+D\s+/i, "");

    title = title.replace(
        /^(and\s+)?(fully playable|playable|complete|interactive)\s+/i,
        ""
    );

    title = title.replace(
        /\s+(using|with|featuring)\s+phaser.*$/i,
        ""
    );

    title = title.replace(
        /\s+(GAMEPLAY|OBJECTIVE|FEATURES|CONTROLS)\s*:.*/i,
        ""
    );

    title = title.replace(/\s+game\.?$/i, "");
    title = title.replace(/[.!?:]+$/, "").trim();

    title = title
        .toLowerCase()
        .replace(/\b[a-z]/g, char => char.toUpperCase());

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

        // Extract game title
        const gameName = extractGameTitle(cleanPrompt);

        console.log("Game Title:", gameName);

        // Generate Phaser game using Gemini
        console.log("Generating Phaser game using Gemini AI...");

        const generatedCode = await generateGameWithAI(
            cleanPrompt,
            gameType,
            difficulty
        );

        if (
            typeof generatedCode !== "string" ||
            !generatedCode.trim()
        ) {
            throw new Error("Gemini returned empty game code.");
        }

        // Validate generated JavaScript
        const validation = validateGeneratedCode(generatedCode);

        if (!validation.valid) {

            console.error(
                "Generated code validation failed:",
                validation.errors
            );

            return res.status(502).json({

                success: false,

                message: "Gemini generated invalid game code.",

                errors: validation.errors

            });

        }

        console.log("Generated game code validated successfully.");

        // =====================================
        // UPLOAD GENERATED GAME TO SUPABASE
        // =====================================

        const savedGame = await saveGeneratedGame(generatedCode);

        if (
            !savedGame ||
            !savedGame.fileName ||
            !savedGame.scriptPath
        ) {

            throw new Error(
                "Generated game upload failed. Missing file information."
            );

        }

        console.log("Generated game uploaded successfully.");
        console.log("File name:", savedGame.fileName);
        console.log("Public URL:", savedGame.scriptPath);

        // =====================================
        // SAVE GAME INFORMATION INTO MYSQL
        // =====================================

        const sql = `
            INSERT INTO games
            (
                user_id,
                game_name,
                game_prompt,
                game_type,
                game_file,
                game_url
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        const [result] = await db.promise().execute(
            sql,
            [
                userId,
                gameName,
                cleanPrompt,
                gameType,
                savedGame.fileName,
                savedGame.scriptPath
            ]
        );

        const gameId = result.insertId;

        // =====================================
        // SAVE GAME GENERATION HISTORY
        // =====================================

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
                gameId
            ]
        );

        console.log("GAME GENERATED AND SAVED SUCCESSFULLY!");
        console.log("Game ID:", gameId);
        console.log("=================================");

        // =====================================
        // SEND RESPONSE TO FRONTEND
        // =====================================

        return res.status(200).json({

            success: true,

            message: "Game generated and saved successfully!",

            game: {

                id: gameId,

                userId: userId,

                title: gameName,

                gameType: gameType,

                difficulty: difficulty,

                fileName: savedGame.fileName,

                scriptPath: savedGame.scriptPath,

                gameUrl: savedGame.scriptPath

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
                game_url,
                created_at
            FROM games
            WHERE user_id = ?
            ORDER BY created_at DESC
        `;

        const [games] = await db.promise().execute(
            sql,
            [userId]
        );

        // Add frontend-friendly URL property
        const formattedGames = games.map(game => ({

            ...game,

            scriptPath: game.game_url,

            gameUrl: game.game_url

        }));

        return res.status(200).json({

            success: true,

            total: formattedGames.length,

            games: formattedGames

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

        const game = games[0];

        return res.status(200).json({

            success: true,

            game: {

                ...game,

                scriptPath: game.game_url,

                gameUrl: game.game_url

            }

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

        if (!/^\d+$/.test(gameId)) {

            return res.status(400).json({

                success: false,

                message: "Invalid game ID."

            });

        }

        connection = await db.promise().getConnection();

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

        // Delete associated game history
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

        // Total generated games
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
