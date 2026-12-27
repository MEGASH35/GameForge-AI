
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const db = require("../config/db");

const googleClient = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID
);


// =====================================
// JWT TOKEN GENERATION
// =====================================

const createToken = (user) => {

    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is missing in .env");
    }

    return jwt.sign(
        {
            id: user.id,
            email: user.email
        },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );
};


// =====================================
// USER REGISTRATION
// =====================================

const registerUser = async (req, res, next) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all fields."
            });
        }

        if (
            typeof password !== "string" ||
            password.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const [existingUsers] = await db.promise().execute(
            "SELECT id FROM users WHERE email = ?",
            [normalizedEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.promise().execute(
            `INSERT INTO users (username, email, password)
             VALUES (?, ?, ?)`,
            [
                username.trim(),
                normalizedEmail,
                hashedPassword
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Registration successful!",
            user: {
                id: result.insertId,
                username: username.trim(),
                email: normalizedEmail
            }
        });

    } catch (error) {
        console.error("Registration error:", error);
        next(error);
    }
};


// =====================================
// NORMAL USER LOGIN
// =====================================

const loginUser = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter email and password."
            });
        }

        const [users] = await db.promise().execute(
            "SELECT * FROM users WHERE email = ?",
            [email.trim().toLowerCase()]
        );

        if (users.length === 0 || !users[0].password) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const user = users[0];

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const token = createToken(user);

        return res.status(200).json({
            success: true,
            message: "Login successful!",
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login error:", error);
        next(error);
    }
};


// =====================================
// GOOGLE LOGIN
// =====================================

const googleLogin = async (req, res, next) => {
    try {
        const { credential } = req.body;

        if (!credential) {
            return res.status(400).json({
                success: false,
                message: "Google credential is required."
            });
        }

        // Verify Google ID token
        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        if (
            !payload ||
            !payload.email ||
            !payload.email_verified ||
            !payload.sub
        ) {
            return res.status(401).json({
                success: false,
                message: "Google account verification failed."
            });
        }

        const googleId = payload.sub;
        const email = payload.email.toLowerCase();
        const username = payload.name || email.split("@")[0];

        // Find existing user
        const [users] = await db.promise().execute(
            `SELECT * FROM users
             WHERE google_id = ? OR email = ?`,
            [googleId, email]
        );

        let user;

        if (users.length > 1) {
            return res.status(409).json({
                success: false,
                message: "Account conflict. Please contact support."
            });
        }

        if (users.length === 1) {

            user = users[0];

            if (
                user.google_id &&
                user.google_id !== googleId
            ) {
                return res.status(409).json({
                    success: false,
                    message: "This email is linked to another Google account."
                });
            }

            // Link Google to an existing email account
            if (!user.google_id) {
                await db.promise().execute(
                    "UPDATE users SET google_id = ? WHERE id = ?",
                    [googleId, user.id]
                );

                user.google_id = googleId;
            }

        } else {

            // Create new Google user
            const [result] = await db.promise().execute(
                `INSERT INTO users
                 (username, email, password, google_id)
                 VALUES (?, ?, NULL, ?)`,
                [username, email, googleId]
            );

            user = {
                id: result.insertId,
                username,
                email
            };
        }

        // Generate JWT
        const token = createToken(user);

        return res.status(200).json({
            success: true,
            message: "Google login successful!",
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Google login error:", error);
        next(error);
    }
};


// =====================================
// EXPORT FUNCTIONS
// =====================================

module.exports = {
    registerUser,
    loginUser,
    googleLogin
};
