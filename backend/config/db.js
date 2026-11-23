const sql = require("mssql");
require("dotenv").config();

const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  port: Number(process.env.DB_PORT) || 1433,
  database: process.env.DB_DATABASE,
  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

const connectDB = async () => {
  try {
    const pool = await sql.connect(dbConfig);
    console.log("SQL Server Connected Successfully!");
    return pool;
  } catch (error) {
    console.error("Database Connection Failed:", error.message);
    throw error;
  }
};

module.exports = { sql, connectDB };
