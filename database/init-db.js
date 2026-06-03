require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const baseConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USER || 'fems_user',
  password: process.env.DB_PASSWORD || 'fems_password',
};

async function init() {
  const adminPool = new Pool({ ...baseConfig, database: 'postgres' });
  const dbName = process.env.DB_NAME || 'fems_db';

  try {
    const exists = await adminPool.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (!exists.rows.length) {
      await adminPool.query(`CREATE DATABASE ${dbName}`);
      console.log(`Database "${dbName}" created.`);
    }
  } finally {
    await adminPool.end();
  }

  const pool = new Pool({ ...baseConfig, database: dbName });
  try {
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await pool.query(schema);
    console.log('Database schema initialized.');
  } finally {
    await pool.end();
  }
}

init().catch((err) => {
  console.error('Init failed:', err.message);
  process.exit(1);
});
