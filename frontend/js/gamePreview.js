
document.addEventListener("DOMContentLoaded", () => {

    // Select preview buttons from index.html
    const previewButtons = document.querySelectorAll(".play-btn");

    // Create preview modal
    const modal = document.createElement("div");
    modal.id = "gamePreviewModal";

    modal.innerHTML = `
        <div class="preview-modal-content">

            <button class="close-preview" type="button">&times;</button>

            <h2 id="previewTitle">Game Preview</h2>

            <div class="preview-screen">
                <div class="preview-icon">🎮</div>

                <h3 id="previewGameName">Game Name</h3>

                <p id="previewDescription">
                    Game preview information
                </p>

                <span class="preview-label">Demo Preview</span>
            </div>

            <p class="preview-note">
                Generate your own game using GameForge AI
                to experience dynamic gameplay.
            </p>

        </div>
    `;

    document.body.appendChild(modal);

    const closeButton = modal.querySelector(".close-preview");

    // Open preview
    previewButtons.forEach((button) => {

        button.addEventListener("click", () => {

            const gameName = button.dataset.game || "Game Preview";

            modal.querySelector("#previewTitle").textContent = gameName;

            modal.querySelector("#previewGameName").textContent = gameName;

            modal.querySelector("#previewDescription").textContent =
                `Explore the ${gameName} game concept.`;

            modal.classList.add("show");

        });

    });

    // Close preview
    closeButton.addEventListener("click", () => {
        modal.classList.remove("show");
    });

    // Close when clicking outside
    modal.addEventListener("click", (event) => {

        if (event.target === modal) {
            modal.classList.remove("show");
        }

    });

    // Close using Escape key
    document.addEventListener("keydown", (event) => {

        if (event.key === "Escape") {
            modal.classList.remove("show");
        }

    });

});