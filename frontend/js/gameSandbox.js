
let gameEngine = null;
let isInitializing = false;
let isGameStarted = false;
let generatedSceneClass = null;
let generatedScriptElement = null;

let resizeObserver = null;

// ========================================
// BACKEND CONFIGURATION
// ========================================

const LOCAL_BACKEND = "http://localhost:5000";

const PRODUCTION_BACKEND =
    "https://gameforge-ai-oc08.onrender.com";

// Supabase public storage configuration
const SUPABASE_URL =
    "https://jxzvtvjxfypbqekzhtzw.supabase.co";

const SUPABASE_BUCKET = "generated-games";

const GAME_CONFIG = {
    width: 800,
    height: 600,
    backgroundColor: "#15152b",
    title: "AI Generated Game",
    scriptTimeout: 45000
};

// ========================================
// ERROR HANDLING
// ========================================

function showError(message) {

    const errorElement =
        document.getElementById("error-message");

    if (errorElement) {
        errorElement.style.display = "block";
        errorElement.textContent = message;
    }

    console.error("Sandbox Error:", message);
}

function hideError() {

    const errorElement =
        document.getElementById("error-message");

    if (errorElement) {
        errorElement.style.display = "none";
        errorElement.textContent = "";
    }
}

// ========================================
// GET BACKEND URL
// ========================================

function getBackendUrl() {

    const hostname = window.location.hostname;

    if (
        hostname === "localhost" ||
        hostname === "127.0.0.1"
    ) {
        return LOCAL_BACKEND;
    }

    return PRODUCTION_BACKEND;
}

// ========================================
// GET GENERATED GAME SCRIPT URL
// ========================================

function getGeneratedScriptUrl() {

    const params =
        new URLSearchParams(window.location.search);

    const scriptPath = params.get("script");

    if (!scriptPath) {
        throw new Error(
            "Generated game script URL is missing."
        );
    }

    let scriptUrl;

    try {
        scriptUrl = new URL(scriptPath);
    } catch (error) {
        throw new Error("Invalid generated game URL.");
    }

    // ========================================
    // ALLOWED ORIGINS
    // ========================================

    const allowedOrigins = [
        LOCAL_BACKEND,
        "http://127.0.0.1:5000",
        PRODUCTION_BACKEND,
        SUPABASE_URL
    ];

    if (!allowedOrigins.includes(scriptUrl.origin)) {
        throw new Error(
            "Generated game storage is not allowed: " +
            scriptUrl.origin
        );
    }

    // ========================================
    // BACKEND FILE VALIDATION
    // ========================================

    const validBackendPath =
        /^\/generated-games\/game-[a-f0-9-]{36}\.js$/i;

    // ========================================
    // SUPABASE FILE VALIDATION
    // ========================================

    const validSupabasePath =
        new RegExp(
            "^/storage/v1/object/public/" +
            SUPABASE_BUCKET +
            "/game-[a-f0-9-]{36}\\.js$",
            "i"
        );

    // ========================================
    // VALIDATE SUPABASE URL
    // ========================================

    if (scriptUrl.origin === SUPABASE_URL) {

        if (
            scriptUrl.protocol !== "https:" ||
            !validSupabasePath.test(scriptUrl.pathname)
        ) {
            throw new Error(
                "Invalid Supabase generated game URL."
            );
        }

    } else {

        // ========================================
        // VALIDATE LOCAL / RENDER URL
        // ========================================

        if (
            !["http:", "https:"].includes(scriptUrl.protocol) ||
            !validBackendPath.test(scriptUrl.pathname)
        ) {
            throw new Error(
                "Invalid backend generated game URL."
            );
        }
    }

    // Reject query strings and fragments
    if (scriptUrl.search || scriptUrl.hash) {
        throw new Error(
            "Generated game URL cannot contain query parameters or fragments."
        );
    }

    console.log("Selected backend:", getBackendUrl());

    console.log(
        "Generated game storage:",
        scriptUrl.origin
    );

    console.log(
        "Generated game URL:",
        scriptUrl.href
    );

    return scriptUrl.href;
}

// ========================================
// LOAD GENERATED JAVASCRIPT
// ========================================

function loadGeneratedScript(scriptUrl) {

    return new Promise((resolve, reject) => {

        if (generatedScriptElement) {
            generatedScriptElement.remove();
            generatedScriptElement = null;
        }

        const script = document.createElement("script");

        script.src = scriptUrl;
        script.async = true;
        script.dataset.generatedGame = "true";

        const timeout = setTimeout(() => {

            script.remove();

            reject(
                new Error(
                    "Generated game loading timed out. " +
                    "Check whether the storage URL is available."
                )
            );

        }, GAME_CONFIG.scriptTimeout);

        script.onload = () => {

            clearTimeout(timeout);

            script.dataset.loaded = "true";

            generatedScriptElement = script;

            console.log(
                "Generated JavaScript loaded successfully."
            );

            resolve();

        };

        script.onerror = () => {

            clearTimeout(timeout);

            script.remove();

            reject(
                new Error(
                    "Unable to load generated JavaScript. " +
                    "Check Supabase storage, bucket permissions, " +
                    "and the generated file URL."
                )
            );

        };

        document.body.appendChild(script);

    });
}

// ========================================
// VALIDATE GENERATED SCENE
// ========================================

function validateGeneratedScene() {

    if (typeof Phaser === "undefined") {
        throw new Error(
            "Phaser 3 failed to load. Check the Phaser CDN."
        );
    }

    if (typeof GameEngine === "undefined") {
        throw new Error(
            "GameEngine failed to load."
        );
    }

    const GeneratedScene =
        window.GeneratedGameScene;

    if (typeof GeneratedScene !== "function") {
        throw new Error(
            "GeneratedGameScene was not found. " +
            "Check the AI-generated JavaScript."
        );
    }

    if (
        !GeneratedScene.prototype ||
        !(GeneratedScene.prototype instanceof Phaser.Scene)
    ) {
        throw new Error(
            "Generated game is not a valid Phaser scene."
        );
    }

    generatedSceneClass = GeneratedScene;

    return GeneratedScene;
}

// ========================================
// START GAME
// ========================================

function startGeneratedGame() {

    if (isGameStarted) {
        console.warn("Game is already running.");
        return;
    }

    const GeneratedScene =
        validateGeneratedScene();

    console.log("Starting Phaser game...");

    gameEngine = new GameEngine();

    gameEngine.start(
        GeneratedScene,
        {
            title: GAME_CONFIG.title,
            width: GAME_CONFIG.width,
            height: GAME_CONFIG.height,
            backgroundColor: GAME_CONFIG.backgroundColor
        }
    );

    isGameStarted = true;

    console.log("Game started successfully.");
}

// ========================================
// MOBILE AND RESPONSIVE RESIZING
// ========================================

function refreshGameScale() {

    if (
        !gameEngine ||
        !gameEngine.game ||
        !isGameStarted
    ) {
        return;
    }

    try {

        gameEngine.game.scale.refresh();

        console.log("Game scale refreshed.");

    } catch (error) {

        console.error(
            "Game resize failed:",
            error
        );
    }
}

// ========================================
// DESTROY CURRENT GAME
// ========================================

function destroyCurrentGame() {

    if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
    }

    if (gameEngine) {

        try {
            gameEngine.destroy();
        } catch (error) {
            console.error(
                "Game destruction error:",
                error
            );
        }

        gameEngine = null;
    }

    isGameStarted = false;
}

// ========================================
// RESTART GAME
// ========================================

function restartGeneratedGame() {

    try {

        hideError();

        if (isInitializing) {
            console.warn(
                "Please wait for game initialization."
            );
            return;
        }

        if (!generatedSceneClass) {
            initializeSandbox();
            return;
        }

        console.log("Restarting game...");

        if (gameEngine && isGameStarted) {

            gameEngine.restart();

            console.log("Game restarted successfully.");

            return;
        }

        destroyCurrentGame();

        startGeneratedGame();

    } catch (error) {

        showError(
            "Unable to restart game: " + error.message
        );

    }
}

// ========================================
// STOP GAME
// ========================================

function stopGeneratedGame() {

    try {

        destroyCurrentGame();

        console.log("Game stopped.");

    } catch (error) {

        showError(
            "Unable to stop game: " + error.message
        );

    }
}

// ========================================
// RECEIVE PARENT MESSAGES
// ========================================

window.addEventListener("message", (event) => {

    if (event.source !== window.parent) {
        return;
    }

    if (
        !event.data ||
        typeof event.data !== "object"
    ) {
        return;
    }

    switch (event.data.action) {

        case "RESTART_GAME":
            restartGeneratedGame();
            break;

        case "STOP_GAME":
            stopGeneratedGame();
            break;

        case "RESIZE_GAME":
            refreshGameScale();
            break;

        default:
            console.warn(
                "Unknown parent message:",
                event.data.action
            );
    }

});

// ========================================
// SCREEN RESIZE AND ORIENTATION
// ========================================

window.addEventListener(
    "resize",
    refreshGameScale
);

window.addEventListener(
    "orientationchange",
    () => {

        setTimeout(() => {
            refreshGameScale();
        }, 250);

    }
);

// ========================================
// INITIALIZE SANDBOX
// ========================================

async function initializeSandbox() {

    if (isInitializing || isGameStarted) {
        return;
    }

    isInitializing = true;

    hideError();

    try {

        console.log("--------------------------------");
        console.log("GAMEFORGE AI SANDBOX");
        console.log("Loading generated game...");
        console.log("--------------------------------");

        const scriptUrl =
            getGeneratedScriptUrl();

        await loadGeneratedScript(scriptUrl);

        validateGeneratedScene();

        startGeneratedGame();

        console.log(
            "GAME INITIALIZATION COMPLETED."
        );

    } catch (error) {

        console.error(
            "Initialization failed:",
            error
        );

        showError(error.message);

    } finally {

        isInitializing = false;

    }
}

// ========================================
// SANDBOX BUTTON EVENTS
// ========================================

function setupSandboxButtons() {

    const restartButton =
        document.getElementById("restart-game");

    const stopButton =
        document.getElementById("stop-game");

    if (restartButton) {
        restartButton.addEventListener(
            "click",
            restartGeneratedGame
        );
    }

    if (stopButton) {
        stopButton.addEventListener(
            "click",
            stopGeneratedGame
        );
    }
}

// ========================================
// PAGE INITIALIZATION
// ========================================

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        setupSandboxButtons
    );

} else {

    setupSandboxButtons();

}

// ========================================
// CLEANUP
// ========================================

window.addEventListener("pagehide", () => {

    destroyCurrentGame();

    if (generatedScriptElement) {
        generatedScriptElement.remove();
        generatedScriptElement = null;
    }

    window.removeEventListener(
        "resize",
        refreshGameScale
    );

});

// ========================================
// START SANDBOX
// ========================================

initializeSandbox();
