
const API_BASE_URL = "http://localhost:5000";


// =====================================
// 1. CHECK BACKEND CONNECTION
// =====================================

async function checkBackend() {

    try {

        const response = await fetch(
            `${API_BASE_URL}/api/health`
        );

        if (!response.ok) {
            throw new Error("Backend health check failed");
        }

        const data = await response.json();

        console.log("Backend connected:", data);

        return data;

    } catch (error) {

        console.error(
            "Backend connection error:",
            error.message
        );

        return null;

    }

}


// =====================================
// 2. GET LOGIN TOKEN
// =====================================

function getAuthToken() {

    const token = localStorage.getItem("gameforgeToken");

    if (!token) {

        console.error(
            "Login token not found. Please login again."
        );

        return null;

    }

    return token;

}


// =====================================
// 3. API REQUEST WITH JWT AUTHENTICATION
// =====================================

async function apiRequest(endpoint, options = {}) {

    try {

        // Get JWT token
        const token = getAuthToken();

        // Prepare headers
        const headers = {

            ...options.headers

        };

        // Add JSON content type when sending JSON
        if (
            options.body &&
            !(options.body instanceof FormData)
        ) {

            headers["Content-Type"] = "application/json";

        }

        // Attach JWT token
        if (token) {

            headers["Authorization"] = `Bearer ${token}`;

        }

        console.log("API Request:", endpoint);

        console.log(
            "Authorization header attached:",
            Boolean(headers["Authorization"])
        );

        // Send request
        const response = await fetch(
            `${API_BASE_URL}${endpoint}`,
            {
                ...options,
                headers: headers
            }
        );

        // Read response
        const data = await response.json();

        // Handle unauthorized request
        if (response.status === 401) {

            console.error("Authentication failed:", data.message);

            throw new Error(
                "Access denied. Please login again."
            );

        }

        // Handle other errors
        if (!response.ok) {

            throw new Error(
                data.message || "API request failed"
            );

        }

        return data;

    } catch (error) {

        console.error(
            "API Error:",
            error.message
        );

        throw error;

    }

}
