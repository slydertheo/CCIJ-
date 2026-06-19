const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.PGHOST     || 'postgres',
  port:     parseInt(process.env.PGPORT || '5432'),
  database: process.env.PGDATABASE || 'cj',
  user:     process.env.PGUSER     || 'cj',
  password: process.env.PGPASSWORD || 'cj',
  
});

module.exports = pool;
