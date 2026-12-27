class GameRenderer {

    constructor() {
        this.iframe = null;
        this.isLoading = false;
    }

    async loadGame(gameConfig) {

        try {

            if (!gameConfig || !gameConfig.scriptPath) {
                throw new Error("Generated game information is missing.");
            }

            if (
                window.location.protocol !== "http:" &&
                window.location.protocol !== "https:"
            ) {
                throw new Error("Please open GameForge AI through a web server.");
            }

            const container = document.getElementById("game-container");

            if (!container) {
                throw new Error("Game container was not found.");
            }

            this.stopGame();
            this.isLoading = true;

            // Select backend automatically
            const isLocal =
                window.location.hostname === "localhost" ||
                window.location.hostname === "127.0.0.1";

            const BACKEND_URL = isLocal
                ? "http://localhost:5000"
                : "https://gameforge-ai-oc08.onrender.com";

            // Extract and validate generated file path
            const scriptPath = new URL(
                gameConfig.scriptPath,
                BACKEND_URL
            ).pathname;

            if (
                !/^\/generated-games\/game-[a-f0-9-]{36}\.js$/i.test(scriptPath)
            ) {
                throw new Error("Invalid generated game file path.");
            }

            // Always load from the correct backend
            const scriptUrl = new URL(
                scriptPath,
                BACKEND_URL
            );

            console.log("Backend URL:", BACKEND_URL);
            console.log("Generated script URL:", scriptUrl.href);

            // Create sandbox URL
            const sandboxUrl = new URL(
                "game-sandbox.html",
                window.location.href
            );

            sandboxUrl.searchParams.set("script", scriptUrl.href);
            sandboxUrl.searchParams.set("refresh", Date.now().toString());

            // Create iframe
            const iframe = document.createElement("iframe");

            this.iframe = iframe;

            iframe.id = "generated-game-frame";
            iframe.title = gameConfig.title || "AI Generated Game";

            iframe.setAttribute("sandbox", "allow-scripts");
            iframe.setAttribute("tabindex", "0");
            iframe.setAttribute("loading", "eager");

            iframe.style.width = "100%";
            iframe.style.height = "100%";
            iframe.style.minHeight = "600px";
            iframe.style.border = "none";
            iframe.style.display = "block";
            iframe.style.background = "#15152b";

            iframe.addEventListener("load", () => {
                if (this.iframe === iframe) {
                    this.isLoading = false;
                    console.log("Game iframe loaded successfully.");
                    iframe.focus();
                }
            });

            iframe.addEventListener("error", () => {
                if (this.iframe === iframe) {
                    this.isLoading = false;
                    console.error("Game iframe failed to load.");
                }
            });

            container.innerHTML = "";
            container.appendChild(iframe);

            iframe.src = sandboxUrl.href;

        } catch (error) {

            this.isLoading = false;

            console.error("Game loading failed:", error);

            const container = document.getElementById("game-container");

            if (container) {
                const errorMessage = document.createElement("p");

                errorMessage.style.color = "#ff4757";
                errorMessage.style.padding = "20px";
                errorMessage.textContent = error.message;

                container.replaceChildren(errorMessage);
            }

            throw error;
        }
    }

    restartGame() {

        if (!this.iframe) {
            console.error("No game is currently loaded.");
            return;
        }

        this.iframe.contentWindow.postMessage(
            { action: "RESTART_GAME" },
            "*"
        );

        console.log("Restart request sent.");
    }

    stopGame() {

        if (this.iframe) {
            this.iframe.src = "about:blank";
            this.iframe.remove();
            this.iframe = null;
        }

        this.isLoading = false;

        console.log("Game renderer stopped.");
    }

    destroy() {

        this.stopGame();

        const container = document.getElementById("game-container");

        if (container) {
            container.innerHTML = "";
        }

        console.log("Game renderer destroyed.");
    }
}

window.GameRenderer = GameRenderer;

console.log("GameRenderer loaded successfully.");