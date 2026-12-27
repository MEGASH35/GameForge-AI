
document.addEventListener("DOMContentLoaded", () => {
    const sidebarLinks = document.querySelectorAll(".sidebar a");

    const currentPage = window.location.pathname.split("/").pop();

    sidebarLinks.forEach((link) => {
        const linkPage = link.getAttribute("href")?.split("#")[0];

        if (linkPage === currentPage) {
            link.classList.add("active");
        }

        link.addEventListener("click", () => {
            sidebarLinks.forEach((item) => {
                item.classList.remove("active");
            });

            link.classList.add("active");
        });
    });
});
