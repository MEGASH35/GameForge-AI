
document.addEventListener("DOMContentLoaded", () => {

    const categoryButtons = document.querySelectorAll(".category");
    const gameCards = document.querySelectorAll(".game-card");

    categoryButtons.forEach((button) => {

        button.addEventListener("click", () => {

            // Get selected category
            const selectedCategory = button.dataset.category;

            // Highlight selected category
            categoryButtons.forEach((btn) => {
                btn.classList.remove("active");
            });

            button.classList.add("active");

            // Filter games
            gameCards.forEach((card) => {

                const gameCategory = card.dataset.category;

                if (
                    selectedCategory === "all" ||
                    selectedCategory === gameCategory
                ) {
                    card.style.display = "";
                } else {
                    card.style.display = "none";
                }

            });

        });

    });

});
