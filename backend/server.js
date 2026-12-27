
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

require("dotenv").config();

const gameRoutes = require("./routes/gameRoutes");
const authRoutes = require("./routes/authRoutes");

// MySQL database connection
const db = require("./config/db");

const app = express();

// =====================================
// MIDDLEWARE
// =====================================

app.use(cors());

app.use(express.json({
    limit: "1mb"
}));

// =====================================
// GENERATED GAMES DIRECTORY
// =====================================

const generatedGamesPath = path.join(
    __dirname,
    "generated-games"
);

// Create directory automatically if missing
if (!fs.existsSync(generatedGamesPath)) {
    fs.mkdirSync(generatedGamesPath, {
        recursive: true
    });
}

console.log(
    "Generated games directory:",
    generatedGamesPath
);

// =====================================
// HOME ROUTE
// =====================================

app.get("/", (req, res) => {
    res.json({
        message: "Welcome to GameForge AI Backend!",
        status: "Server is running"
    });
});

// =====================================
// HEALTH CHECK
// =====================================

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "GameForge AI API is working"
    });
});

// =====================================
// DATABASE HEALTH CHECK
// =====================================

app.get("/api/db-health", (req, res) => {
    db.query("SELECT 1", (err) => {

        if (err) {
            console.error(
                "Database Error:",
                err.message
            );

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

// =====================================
// GAME GENERATION ROUTES
// =====================================

app.use("/api/games", gameRoutes);

// =====================================
// AUTHENTICATION ROUTES
// =====================================

app.use("/api/auth", authRoutes);

// =====================================
// SERVE GENERATED GAME JAVASCRIPT
// =====================================

app.use(
    "/generated-games",
    express.static(generatedGamesPath, {
        index: false,
        dotfiles: "deny",
        setHeaders: (res) => {
            res.setHeader(
                "X-Content-Type-Options",
                "nosniff"
            );

            res.setHeader(
                "Cache-Control",
                "no-store"
            );
        }
    })
);

// =====================================
// ERROR HANDLING
// =====================================

app.use((err, req, res, next) => {

    console.error(
        "Server Error:",
        err.message
    );

    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Internal server error"
    });
});

// =====================================
// START SERVER
// =====================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {

    console.log(
        `GameForge AI server running on port ${PORT}`
    );

    console.log(
        `Generated games directory: ${generatedGamesPath}`
    );

});
