

const mysql = require("mysql2");

const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "gameforge_db",

    // Enable TLS for TiDB Cloud
    ssl: process.env.DB_SSL === "true"
        ? {
            minVersion: "TLSv1.2"
        }
        : undefined,

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test database connection
db.getConnection((err, connection) => {
    if (err) {
        console.error("MySQL Connection Failed:", err.message);
        return;
    }

    console.log("MySQL / TiDB Database Connected Successfully!");

    connection.release();
});

module.exports = db;