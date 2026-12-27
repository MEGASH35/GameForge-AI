const generateBtn = document.getElementById("generateBtn");
const gamePrompt = document.getElementById("gamePrompt");
const gameType = document.getElementById("gameType");
const difficulty = document.getElementById("difficulty");
const generationStatus = document.getElementById("generationStatus");

const gamesContainer = document.getElementById("generatedGamesContainer");
const searchInput = document.getElementById("searchInput");

let savedGames = [];
let selectedGameType = "all";


// ========================================
// 1. CREATE GAME TYPE FILTER
// ========================================

function createGameFilter() {

    if (!gamesContainer) return;

    if (document.getElementById("generatedGameFilter")) return;

    const filter = document.createElement("select");

    filter.id = "generatedGameFilter";
    filter.className = "generated-game-filter";

    filter.innerHTML = `
        <option value="all">All Game Types</option>
        <option value="2D">2D Game</option>
        <option value="platformer">Platformer</option>
        <option value="puzzle">Puzzle</option>
        <option value="action">Action</option>
        <option value="adventure">Adventure</option>
    `;

    filter.addEventListener("change", () => {

        selectedGameType = filter.value;

        displayGeneratedGames();

    });

    gamesContainer.parentNode.insertBefore(
        filter,
        gamesContainer
    );

}


// ========================================
// 2. LOAD SAVED GAMES FROM MYSQL
// ========================================

async function loadSavedGames() {

    if (!gamesContainer) return;

    gamesContainer.innerHTML = `
        <p class="empty-games">Loading your saved games...</p>
    `;

    try {

        const response = await apiRequest(
            "/api/games/saved",
            {
                method: "GET"
            }
        );

        if (!response.success) {

            throw new Error(
                response.message || "Unable to load saved games."
            );

        }

        savedGames = (response.games || []).map(game => {

            const fileName = game.game_file || "";

            const scriptPath =
                fileName.startsWith("http://") ||
                fileName.startsWith("https://")
                    ? fileName
                    : `${API_BASE_URL}/generated-games/${encodeURIComponent(
                        fileName.split("/").pop()
                    )}`;

            return {

                id: game.id,

                title: game.game_name || "Untitled Game",

                description: game.game_prompt || "",

                gameType: game.game_type || "2D",

                fileName: fileName,

                scriptPath: scriptPath,

                createdAt: game.created_at

            };

        });

        displayGeneratedGames();

        console.log(
            "Saved games loaded from MySQL:",
            savedGames
        );

    } catch (error) {

        console.error("Loading games failed:", error);

        savedGames = [];

        gamesContainer.innerHTML = `
            <p class="empty-games">
                ${escapeHTML(error.message)}
            </p>
        `;

    }

}


// ========================================
// 3. SAFE HTML TEXT
// ========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];

    });

}


// ========================================
// 4. DISPLAY SAVED GAMES
// ========================================

function displayGeneratedGames() {

    if (!gamesContainer) return;

    gamesContainer.innerHTML = "";

    const searchText = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    // Filter games by title, description and type

    const filteredGames = savedGames.filter(game => {

        const title = String(game.title || "").toLowerCase();

        const description =
            String(game.description || "").toLowerCase();

        const type = String(game.gameType || "").toLowerCase();

        const matchesSearch =
            title.includes(searchText) ||
            description.includes(searchText) ||
            type.includes(searchText);

        const matchesType =
            selectedGameType === "all" ||
            type === selectedGameType.toLowerCase();

        return matchesSearch && matchesType;

    });


    // No matching games

    if (filteredGames.length === 0) {

        gamesContainer.innerHTML = `
            <p class="empty-games">
                ${savedGames.length === 0
                    ? "No generated games yet. Create your first game!"
                    : "No matching games found. Try another search."}
            </p>
        `;

        return;

    }


    // Display game cards

    filteredGames.forEach(game => {

        const card = document.createElement("div");

        card.className = "generated-game-card";


        // GAME TITLE

        const title = document.createElement("h3");

        title.textContent = game.title;


        // PLAY BUTTON

        const playButton = document.createElement("button");

        playButton.type = "button";

        playButton.className = "play-generated-btn";

        playButton.textContent = "▶ Play Now";

        playButton.addEventListener("click", () => {

            if (!game.scriptPath) {

                alert("Game file path is missing.");

                return;

            }

            sessionStorage.setItem(
                "generatedGame",
                JSON.stringify(game)
            );

            window.location.href = "./play.html";

        });


        // DELETE BUTTON

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";

        deleteButton.className = "delete-generated-btn";

        deleteButton.textContent = "🗑 Delete";

        deleteButton.addEventListener("click", () => {

            deleteGeneratedGame(game, deleteButton);

        });


        // ADD ELEMENTS TO CARD

        card.appendChild(title);

        card.appendChild(playButton);

        card.appendChild(deleteButton);

        gamesContainer.appendChild(card);

    });

}


// ========================================
// 5. DELETE GAME FROM MYSQL
// ========================================

async function deleteGeneratedGame(game, button) {

    const confirmation = confirm(
        `Are you sure you want to delete "${game.title}"?`
    );

    if (!confirmation) return;

    button.disabled = true;

    button.textContent = "Deleting...";

    try {

        const response = await apiRequest(
            `/api/games/saved/${encodeURIComponent(game.id)}`,
            {
                method: "DELETE"
            }
        );

        if (!response.success) {

            throw new Error(
                response.message || "Unable to delete game."
            );

        }

        // Remove deleted game from frontend list

        savedGames = savedGames.filter(
            savedGame => savedGame.id !== game.id
        );

        displayGeneratedGames();

        console.log("Game deleted:", game.title);

    } catch (error) {

        console.error("Game deletion failed:", error);

        alert(error.message);

        button.disabled = false;

        button.textContent = "🗑 Delete";

    }

}


// ========================================
// 6. GENERATE NEW GAME
// ========================================

if (generateBtn) {

    generateBtn.addEventListener("click", async () => {

        const prompt = gamePrompt.value.trim();

        if (prompt.length < 10) {

            generationStatus.textContent =
                "Please enter at least 10 characters.";

            return;

        }

        generateBtn.disabled = true;

        generateBtn.textContent = "Generating...";

        generationStatus.textContent =
            "Gemini is generating your custom game...";

        try {

            const response = await apiRequest(
                "/api/games/generate",
                {
                    method: "POST",

                    body: JSON.stringify({

                        prompt: prompt,

                        gameType: gameType.value,

                        difficulty: difficulty.value

                    })

                }
            );

            if (!response.success || !response.game) {

                throw new Error(
                    response.message || "Game generation failed."
                );

            }

            generationStatus.textContent =
                "Game generated successfully! Loading your saved games...";

            // Reload games directly from MySQL

            await loadSavedGames();

            // Scroll to My Generated Games

            const generatedSection =
                document.getElementById("generated-games");

            if (generatedSection) {

                generatedSection.scrollIntoView({
                    behavior: "smooth"
                });

            }

            generationStatus.textContent =
                "Your game was generated and saved successfully!";

            // Clear prompt after successful generation

            gamePrompt.value = "";

        } catch (error) {

            console.error("Generation error:", error);

            generationStatus.textContent =
                error.message || "Unable to generate game.";

        } finally {

            generateBtn.disabled = false;

            generateBtn.textContent = "✨ Generate Game";

        }

    });

}


// ========================================
// 7. SEARCH SAVED GAMES
// ========================================

if (searchInput) {

    searchInput.addEventListener("input", () => {

        displayGeneratedGames();

    });

}


// ========================================
// 8. INITIALIZE GAME HISTORY
// ========================================

document.addEventListener("DOMContentLoaded", async () => {

    createGameFilter();

    await loadSavedGames();

});
