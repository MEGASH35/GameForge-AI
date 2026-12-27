const API_BASE_URL = window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
    ? "http://localhost:5000"
    : "https://gameforge-ai-oc08.onrender.com";

// =====================================
// 1. CHECK BACKEND CONNECTION
// =====================================

async function checkBackend() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/health`);

        if (!response.ok) {
            throw new Error("Backend health check failed");
        }

        const data = await response.json();
        console.log("Backend connected:", data);

        return data;
    } catch (error) {
        console.error("Backend connection error:", error.message);
        return null;
    }
}

// =====================================
// 2. GET LOGIN TOKEN
// =====================================

function getAuthToken() {
    const token = localStorage.getItem("gameforgeToken");

    if (!token) {
        console.error("Login token not found. Please login again.");
        return null;
    }

    return token;
}

// =====================================
// 3. API REQUEST WITH JWT AUTHENTICATION
// =====================================

async function apiRequest(endpoint, options = {}) {
    try {
        const token = getAuthToken();

        const headers = {
            ...options.headers
        };

        if (
            options.body &&
            !(options.body instanceof FormData)
        ) {
            headers["Content-Type"] = "application/json";
        }

        if (token) {
            headers["Authorization"] = `Bearer ${token}`;
        }

        console.log("API Request:", endpoint);
        console.log("Backend URL:", API_BASE_URL);
        console.log(
            "Authorization header attached:",
            Boolean(headers["Authorization"])
        );

        const response = await fetch(
            `${API_BASE_URL}${endpoint}`,
            {
                ...options,
                headers
            }
        );

        const data = await response.json();

        if (response.status === 401) {
            throw new Error("Access denied. Please login again.");
        }

        if (!response.ok) {
            throw new Error(
                data.message || "API request failed"
            );
        }

        return data;

    } catch (error) {
        console.error("API Error:", error.message);
        throw error;
    }
}