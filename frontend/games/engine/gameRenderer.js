
class GameRenderer {

    constructor() {
        this.iframe = null;
        this.isLoading = false;
    }

    // ========================================
    // LOAD GENERATED GAME
    // ========================================

    async loadGame(gameConfig) {

        try {

            if (!gameConfig || !gameConfig.scriptPath) {
                throw new Error(
                    "Generated game information is missing."
                );
            }

            // Check that the page is running through HTTP
            if (
                window.location.protocol !== "http:" &&
                window.location.protocol !== "https:"
            ) {
                throw new Error(
                    "Please open GameForge AI using Live Server, not directly from File Explorer."
                );
            }

            const container =
                document.getElementById("game-container");

            if (!container) {
                throw new Error("Game container was not found.");
            }

            // Stop previous game
            this.stopGame();

            this.isLoading = true;

            // ========================================
            // VALIDATE GENERATED GAME URL
            // ========================================

            const scriptUrl = new URL(
                gameConfig.scriptPath,
                "http://localhost:5000"
            );

            const allowedOrigins = [
                "http://localhost:5000",
                "http://127.0.0.1:5000"
            ];

            if (!allowedOrigins.includes(scriptUrl.origin)) {
                throw new Error(
                    "Invalid generated game URL."
                );
            }

            if (
                !/^\/generated-games\/game-[a-f0-9-]{36}\.js$/i
                    .test(scriptUrl.pathname)
            ) {
                throw new Error(
                    "Invalid generated game file path."
                );
            }

            // ========================================
            // CREATE SANDBOX URL
            // ========================================

            const sandboxUrl = new URL(
                "game-sandbox.html",
                window.location.href
            );

            sandboxUrl.searchParams.set(
                "script",
                scriptUrl.href
            );

            sandboxUrl.searchParams.set(
                "refresh",
                Date.now().toString()
            );

            console.log(
                "Game sandbox URL:",
                sandboxUrl.href
            );

            console.log(
                "Generated script URL:",
                scriptUrl.href
            );

            // ========================================
            // CREATE IFRAME
            // ========================================

            const iframe = document.createElement("iframe");

            this.iframe = iframe;

            iframe.id = "generated-game-frame";

            iframe.title =
                gameConfig.title || "AI Generated Game";

            // Keep the generated game sandboxed
            iframe.setAttribute(
                "sandbox",
                "allow-scripts"
            );

            iframe.setAttribute("tabindex", "0");
            iframe.setAttribute("loading", "eager");

            iframe.style.width = "100%";
            iframe.style.height = "100%";
            iframe.style.minHeight = "600px";
            iframe.style.border = "none";
            iframe.style.display = "block";
            iframe.style.background = "#15152b";

            // ========================================
            // IFRAME LOAD EVENT
            // ========================================

            iframe.addEventListener("load", () => {

                if (this.iframe === iframe) {

                    this.isLoading = false;

                    console.log(
                        "Game iframe loaded successfully."
                    );

                    iframe.focus();
                }

            });

            // ========================================
            // IFRAME ERROR EVENT
            // ========================================

            iframe.addEventListener("error", () => {

                if (this.iframe === iframe) {

                    this.isLoading = false;

                    console.error(
                        "Game iframe failed to load."
                    );

                }

            });

            // ========================================
            // DISPLAY GAME
            // ========================================

            container.innerHTML = "";

            container.appendChild(iframe);

            iframe.src = sandboxUrl.href;

        } catch (error) {

            this.isLoading = false;

            console.error(
                "Game loading failed:",
                error
            );

            const container =
                document.getElementById("game-container");

            if (container) {

                const errorMessage =
                    document.createElement("p");

                errorMessage.style.color = "#ff4757";
                errorMessage.style.padding = "20px";
                errorMessage.textContent = error.message;

                container.replaceChildren(errorMessage);
            }

            throw error;
        }
    }


    // ========================================
    // RESTART GAME
    // ========================================

    restartGame() {

        if (!this.iframe) {
            console.error("No game is currently loaded.");
            return;
        }

        try {

            this.iframe.contentWindow.postMessage(
                { action: "RESTART_GAME" },
                "*"
            );

            console.log("Restart request sent.");

        } catch (error) {

            console.error(
                "Restart request failed:",
                error
            );

        }
    }


    // ========================================
    // STOP GAME
    // ========================================

    stopGame() {

        if (this.iframe) {

            this.iframe.src = "about:blank";

            this.iframe.remove();

            this.iframe = null;
        }

        this.isLoading = false;

        console.log("Game renderer stopped.");
    }


    // ========================================
    // DESTROY RENDERER
    // ========================================

    destroy() {

        this.stopGame();

        const container =
            document.getElementById("game-container");

        if (container) {
            container.innerHTML = "";
        }

        console.log("Game renderer destroyed.");
    }

}


// ========================================
// EXPOSE GAME RENDERER
// ========================================

window.GameRenderer = GameRenderer;

console.log("GameRenderer loaded successfully.");
