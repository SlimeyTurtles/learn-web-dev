const mysql = require('mysql2');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'avinh',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'videoapp',
    waitForConnections: true,
    connectionLimit: 20,
    maxidle: 10,
    idleTimeout: 30000,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
});

module.exports = pool.promise();