const mysql = require('mysql2');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'avinh',
    password: 'password',
    database: 'videoapp',
    waitForConnections: true,
    connectionLimit: 20,
    maxidle: 10,
    idleTimeout: 30000,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
});

module.exports = pool.promise();