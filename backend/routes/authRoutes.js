
const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    googleLogin
} = require("../controllers/authController");

// Normal email/password registration
router.post("/register", registerUser);

// Normal email/password login
router.post("/login", loginUser);

// Google login
router.post("/google", googleLogin);

module.exports = router;
