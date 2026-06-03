require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME || 'fems_db',
  user: process.env.DB_USER || 'fems_user',
  password: process.env.DB_PASSWORD || 'fems_password',
});

async function seed() {
  const hash = await bcrypt.hash('Password123!', 12);

  // Only the default Admin is seeded — Inspectors and Users are created via admin / public registration
  await pool.query(
    `INSERT INTO users (id, first_name, last_name, email, password_hash, role)
     VALUES ('a0000000-0000-4000-8000-000000000001', 'System', 'Admin', 'admin@fems.com', $1, 'admin')
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin'`,
    [hash]
  );

  const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');
  const statements = seedSql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.startsWith('INSERT'));

  for (const stmt of statements) {
    if (stmt.includes('users (id')) continue;
    try {
      await pool.query(stmt);
    } catch (err) {
      if (err.code !== '23505') console.warn('Seed warning:', err.message);
    }
  }

  console.log('Seed completed.');
  console.log('Default Admin: admin@fems.com / Password123!');
  await pool.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
