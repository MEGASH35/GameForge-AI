
class GameRenderer {

    constructor() {
        this.iframe = null;
        this.isLoading = false;
        this.resizeObserver = null;
        this.container = null;

        this.supabaseUrl =
            "https://jxzvtvjxfypbqekzhtzw.supabase.co";

        this.supabaseBucket = "generated-games";
    }


    // =====================================
    // GET AND VALIDATE GAME URL
    // =====================================

    getGameScriptUrl(gameConfig) {

        if (!gameConfig) {
            throw new Error("Generated game information is missing.");
        }

        let originalUrl =
            gameConfig.scriptPath ||
            gameConfig.gameUrl ||
            gameConfig.game_url ||
            null;

        // Fallback using stored filename
        if (!originalUrl && gameConfig.game_file) {

            const fileName = gameConfig.game_file;

            if (!/^game-[a-f0-9-]{36}\.js$/i.test(fileName)) {
                throw new Error("Invalid generated game filename.");
            }

            originalUrl =
                `${this.supabaseUrl}/storage/v1/object/public/` +
                `${this.supabaseBucket}/${fileName}`;
        }

        if (!originalUrl || typeof originalUrl !== "string") {
            throw new Error("Generated game URL is missing.");
        }

        let scriptUrl;

        try {
            scriptUrl = new URL(originalUrl);
        } catch (error) {
            throw new Error("Invalid generated game URL.");
        }

        const isLocal =
            window.location.hostname === "localhost" ||
            window.location.hostname === "127.0.0.1";

        const backendUrl = isLocal
            ? "http://localhost:5000"
            : "https://gameforge-ai-oc08.onrender.com";

        // Validate filename
        const fileMatch = scriptUrl.pathname.match(
            /game-[a-f0-9-]{36}\.js$/i
        );

        if (!fileMatch) {
            throw new Error("Invalid generated JavaScript filename.");
        }

        const fileName = fileMatch[0];

        // =====================================
        // CONVERT OLD RENDER URL TO SUPABASE
        // =====================================

        if (
            scriptUrl.origin === backendUrl &&
            scriptUrl.pathname.startsWith("/generated-games/")
        ) {

            console.warn(
                "Old Render URL detected. Converting to Supabase URL."
            );

            scriptUrl = new URL(
                `/storage/v1/object/public/${this.supabaseBucket}/${fileName}`,
                this.supabaseUrl
            );
        }

        // =====================================
        // VALIDATE STORAGE DOMAIN
        // =====================================

        const isSupabase =
            scriptUrl.origin === this.supabaseUrl &&
            scriptUrl.pathname.startsWith(
                `/storage/v1/object/public/${this.supabaseBucket}/`
            );

        const isLocalStorage =
            isLocal &&
            scriptUrl.origin === backendUrl &&
            scriptUrl.pathname.startsWith("/generated-games/");

        if (!isSupabase && !isLocalStorage) {
            throw new Error("Generated game URL is not an approved storage URL.");
        }

        console.log("Generated game storage:", scriptUrl.origin);
        console.log("Final generated script URL:", scriptUrl.href);

        return scriptUrl.href;
    }


    // =====================================
    // LOAD GENERATED GAME
    // =====================================

    async loadGame(gameConfig) {

        try {

            if (
                window.location.protocol !== "http:" &&
                window.location.protocol !== "https:"
            ) {
                throw new Error(
                    "Please open GameForge AI through a web server."
                );
            }

            const container =
                document.getElementById("game-container");

            if (!container) {
                throw new Error("Game container was not found.");
            }

            this.stopGame();

            this.container = container;
            this.isLoading = true;

            const scriptUrl =
                this.getGameScriptUrl(gameConfig);

            console.log("=================================");
            console.log("GAMEFORGE AI SANDBOX");
            console.log("Loading generated game...");
            console.log("Generated script URL:", scriptUrl);
            console.log("=================================");

            // =====================================
            // CREATE SANDBOX URL
            // =====================================

            const sandboxUrl = new URL(
                "game-sandbox.html",
                window.location.href
            );

            sandboxUrl.searchParams.set(
                "script",
                scriptUrl
            );

            sandboxUrl.searchParams.set(
                "refresh",
                Date.now().toString()
            );

            // =====================================
            // CREATE RESPONSIVE IFRAME
            // =====================================

            const iframe = document.createElement("iframe");

            this.iframe = iframe;

            iframe.id = "generated-game-frame";

            iframe.title =
                gameConfig.title ||
                gameConfig.game_name ||
                "AI Generated Game";

            iframe.setAttribute("sandbox", "allow-scripts");
            iframe.setAttribute("tabindex", "0");
            iframe.setAttribute("loading", "eager");

            iframe.setAttribute(
                "allow",
                "fullscreen; autoplay"
            );

            Object.assign(iframe.style, {

                width: "100%",
                height: "100%",
                minWidth: "0",
                minHeight: "0",
                maxWidth: "100%",
                border: "none",
                display: "block",
                background: "#15152b",
                touchAction: "none",
                pointerEvents: "auto",
                overflow: "hidden"

            });

            // =====================================
            // IFRAME LOAD EVENT
            // =====================================

            iframe.addEventListener("load", () => {

                if (this.iframe !== iframe) return;

                this.isLoading = false;

                console.log(
                    "Game iframe loaded successfully."
                );

                iframe.focus();

                this.resizeGame();

            });

            // =====================================
            // IFRAME ERROR EVENT
            // =====================================

            iframe.addEventListener("error", () => {

                if (this.iframe !== iframe) return;

                this.isLoading = false;

                console.error(
                    "Game iframe failed to load."
                );

            });

            // =====================================
            // DISPLAY GAME
            // =====================================

            container.innerHTML = "";

            container.appendChild(iframe);

            iframe.src = sandboxUrl.href;

            // =====================================
            // OBSERVE CONTAINER RESIZING
            // =====================================

            if ("ResizeObserver" in window) {

                this.resizeObserver = new ResizeObserver(() => {
                    this.resizeGame();
                });

                this.resizeObserver.observe(container);

            }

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


    // =====================================
    // RESPONSIVE GAME RESIZING
    // =====================================

    resizeGame() {

        if (!this.iframe || !this.container) {
            return;
        }

        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        if (!width || !height) {
            return;
        }

        console.log(
            "Game container resized:",
            width,
            height
        );

        try {

            this.iframe.contentWindow.postMessage(
                {
                    action: "RESIZE_GAME",
                    width: width,
                    height: height
                },
                "*"
            );

        } catch (error) {

            console.warn(
                "Unable to send resize message:",
                error
            );

        }
    }


    // =====================================
    // RESTART GAME
    // =====================================

    restartGame() {

        if (!this.iframe) {

            console.error(
                "No game is currently loaded."
            );

            return;
        }

        this.iframe.contentWindow.postMessage(
            {
                action: "RESTART_GAME"
            },
            "*"
        );

        console.log("Restart request sent.");
    }


    // =====================================
    // STOP GAME
    // =====================================

    stopGame() {

        if (this.resizeObserver) {

            this.resizeObserver.disconnect();

            this.resizeObserver = null;
        }

        if (this.iframe) {

            this.iframe.src = "about:blank";

            this.iframe.remove();

            this.iframe = null;
        }

        this.container = null;

        this.isLoading = false;

        console.log("Game renderer stopped.");
    }


    // =====================================
    // DESTROY GAME RENDERER
    // =====================================

    destroy() {

        this.stopGame();

        const container =
            document.getElementById("game-container");

        if (container) {
            container.innerHTML = "";
        }

        console.log("GameRenderer destroyed.");
    }

}


// =====================================
// GLOBAL GAME RENDERER
// =====================================

window.GameRenderer = GameRenderer;

console.log("GameRenderer loaded successfully.");
