// backend/db.js

import pkg from "pg";
const { Pool } = pkg;

const pool = new Pool({
  user: "postgres",      // seu usuário pgAdmin
  host: "localhost",
  database: "postgres",  // nome do banco
  password: "123", // senha do pgAdmin
  port: 5432
});

export default pool;