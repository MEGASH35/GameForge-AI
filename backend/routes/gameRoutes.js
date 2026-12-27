
const express = require("express");
const router = express.Router();

const {
    generateGame,
    getSavedGames,
    getGameById,
    deleteGame,
    getGameStats
} = require("../controllers/gameController");

// JWT Authentication Middleware
const authMiddleware = require("../middleware/authMiddleware");

// Generate a new game (Login required)
router.post("/generate", authMiddleware, generateGame);

// Get all saved games (Login required)
router.get("/saved", authMiddleware, getSavedGames);

// Get one saved game (Login required)
router.get("/saved/:id", authMiddleware, getGameById);

// Delete a saved game (Login required)
router.delete("/saved/:id", authMiddleware, deleteGame);

// Get game dashboard statistics (Login required)
router.get("/stats", authMiddleware, getGameStats);

module.exports = router;
