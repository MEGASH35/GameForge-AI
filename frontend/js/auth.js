
document.addEventListener("DOMContentLoaded", () => {

    // Check login session
    const token = localStorage.getItem("gameforgeToken");
    const userData = localStorage.getItem("gameforgeUser");

    if (!token || !userData) {
        window.location.href = "login.html";
        return;
    }

    let user;

    try {
        user = JSON.parse(userData);
    } catch (error) {
        localStorage.removeItem("gameforgeToken");
        localStorage.removeItem("gameforgeUser");
        window.location.href = "login.html";
        return;
    }

    // Display logged-in user
    const profileName = document.getElementById("profileName");
    const userAvatar = document.getElementById("userAvatar");

    const username = user.username || user.name || user.email || "User";

    if (profileName) {
        profileName.textContent = username;
    }

    if (userAvatar) {
        userAvatar.textContent = username.charAt(0).toUpperCase();
    }

    // Logout
    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            localStorage.removeItem("gameforgeToken");
            localStorage.removeItem("gameforgeUser");

            window.location.href = "login.html";
        });
    }

});
