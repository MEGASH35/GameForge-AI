
const express = require("express");
const cors = require("cors");
const path = require("path");

require("dotenv").config();

const gameRoutes = require("./routes/gameRoutes");
const authRoutes = require("./routes/authRoutes");

// MySQL database connection
const db = require("./config/db");

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Home route
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to GameForge AI Backend!",
        status: "Server is running"
    });
});

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "GameForge AI API is working"
    });
});

// Database health check
app.get("/api/db-health", (req, res) => {
    db.query("SELECT 1", (err) => {
        if (err) {
            console.error("Database Error:", err.message);

            return res.status(500).json({
                success: false,
                message: "Database connection failed"
            });
        }

        res.json({
            success: true,
            message: "MySQL Database is working!"
        });
    });
});

// Game generation routes
app.use("/api/games", gameRoutes);

// Authentication routes
app.use("/api/auth", authRoutes);

// Serve generated game JavaScript files
const generatedGamesPath = path.resolve(
    __dirname,
    "../frontend/generated-games"
);

app.use(
    "/generated-games",
    express.static(generatedGamesPath, {
        index: false,
        dotfiles: "deny",
        setHeaders: (res) => {
            res.setHeader("X-Content-Type-Options", "nosniff");
        }
    })
);

// Error handling
app.use((err, req, res, next) => {
    console.error("Server Error:", err.message);

    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Internal server error"
    });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(
        `GameForge AI server running at http://localhost:${PORT}`
    );

    console.log(
        `Generated games directory: ${generatedGamesPath}`
    );
});
