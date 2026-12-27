
let gameEngine = null;
let isInitializing = false;
let isGameStarted = false;
let generatedSceneClass = null;
let generatedScriptElement = null;

// ========================================
// GAME CONFIGURATION
// ========================================

const GAME_CONFIG = {
    width: 800,
    height: 600,
    backgroundColor: "#15152b",
    title: "AI Generated Game",
    scriptTimeout: 30000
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
        scriptUrl = new URL(
            scriptPath,
            window.location.href
        );
    } catch (error) {
        throw new Error("Invalid generated game URL.");
    }

    const allowedOrigins = [
        "http://localhost:5000",
        "http://127.0.0.1:5000"
    ];

    if (!allowedOrigins.includes(scriptUrl.origin)) {
        throw new Error(
            "Invalid generated game script origin."
        );
    }

    const validPath =
        /^\/generated-games\/game-[a-f0-9-]{36}\.js$/i;

    if (!validPath.test(scriptUrl.pathname)) {
        throw new Error(
            "Invalid generated game file path."
        );
    }

    if (scriptUrl.protocol !== "http:") {
        throw new Error(
            "Unsupported generated game URL protocol."
        );
    }

    return scriptUrl.href;
}

// ========================================
// LOAD GENERATED JAVASCRIPT
// ========================================

function loadGeneratedScript(scriptUrl) {

    return new Promise((resolve, reject) => {

        // Prevent duplicate script loading
        if (
            generatedScriptElement &&
            generatedScriptElement.dataset.loaded === "true"
        ) {
            resolve();
            return;
        }

        const script = document.createElement("script");

        script.src = scriptUrl;
        script.async = true;
        script.dataset.generatedGame = "true";

        const timeout = setTimeout(() => {

            script.remove();

            reject(
                new Error(
                    "Game script loading timed out."
                )
            );

        }, GAME_CONFIG.scriptTimeout);

        script.onload = () => {

            clearTimeout(timeout);

            script.dataset.loaded = "true";

            generatedScriptElement = script;

            console.log(
                "Generated game script loaded."
            );

            resolve();

        };

        script.onerror = () => {

            clearTimeout(timeout);

            script.remove();

            reject(
                new Error(
                    "Unable to load generated JavaScript. " +
                    "Check the backend server and generated file."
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
        throw new Error("Phaser 3 failed to load.");
    }

    if (typeof GameEngine === "undefined") {
        throw new Error("GameEngine failed to load.");
    }

    const GeneratedScene =
        window.GeneratedGameScene;

    if (typeof GeneratedScene !== "function") {
        throw new Error(
            "GeneratedGameScene was not found in generated JavaScript."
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
// DESTROY CURRENT GAME
// ========================================

function destroyCurrentGame() {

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

        // Use existing engine restart when possible
        if (gameEngine && isGameStarted) {

            gameEngine.restart();

            console.log(
                "Game restarted successfully."
            );

            return;
        }

        // Recreate game if it was stopped
        destroyCurrentGame();

        gameEngine = new GameEngine();

        gameEngine.start(
            generatedSceneClass,
            {
                title: GAME_CONFIG.title,
                width: GAME_CONFIG.width,
                height: GAME_CONFIG.height,
                backgroundColor: GAME_CONFIG.backgroundColor
            }
        );

        isGameStarted = true;

        console.log(
            "Game restarted successfully."
        );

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
// RECEIVE MESSAGES FROM GAME RENDERER
// ========================================

window.addEventListener("message", (event) => {

    // Accept messages only from the parent iframe owner
    if (event.source !== window.parent) {
        return;
    }

    if (!event.data || typeof event.data !== "object") {
        return;
    }

    switch (event.data.action) {

        case "RESTART_GAME":
            restartGeneratedGame();
            break;

        case "STOP_GAME":
            stopGeneratedGame();
            break;

        default:
            console.warn(
                "Unknown parent message:",
                event.data.action
            );
    }

});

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

        // Step 1: Get generated script URL
        const scriptUrl =
            getGeneratedScriptUrl();

        console.log(
            "Generated script:",
            scriptUrl
        );

        // Step 2: Load generated script
        await loadGeneratedScript(scriptUrl);

        // Step 3: Validate generated scene
        validateGeneratedScene();

        // Step 4: Start game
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

});

// ========================================
// START SANDBOX
// ========================================

initializeSandbox();
