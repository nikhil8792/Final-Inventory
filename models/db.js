// models/db.js
const mysql = require('mysql2');

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'Nikhildhupadal7#',       // <-- Replace with your MySQL password
  database: 'inventory_db'
});

module.exports = pool.promise();
