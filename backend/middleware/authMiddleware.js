
const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
    try {

        const authHeader = req.headers.authorization;

        // Check whether token exists
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            console.log("AUTH ERROR: Authorization token missing");

            return res.status(401).json({
                success: false,
                message: "Access denied. Please login first."
            });
        }

        const token = authHeader.split(" ")[1];

        // Check JWT secret
        if (!process.env.JWT_SECRET) {
            console.error("AUTH ERROR: JWT_SECRET is missing");

            return res.status(500).json({
                success: false,
                message: "Server authentication configuration error"
            });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        console.log("Authenticated user:", decoded);

        req.user = decoded;

        next();

    } catch (error) {

        console.error("JWT Verification Error:", error.message);

        return res.status(401).json({
            success: false,
            message: "Invalid or expired token. Please login again."
        });
    }
};

module.exports = authMiddleware;
