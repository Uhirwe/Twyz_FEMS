require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });

const { Pool } = require('pg');

const buildPoolConfig = () => ({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME || 'fems_db',
  user: process.env.DB_USER || 'fems_user',
  password: process.env.DB_PASSWORD || 'fems_password',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

const pool = new Pool(buildPoolConfig());

pool.on('error', (err) => {
  console.error('Unexpected database error:', err);
});

module.exports = { pool, query: (text, params) => pool.query(text, params), buildPoolConfig };
