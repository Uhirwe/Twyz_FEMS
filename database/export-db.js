require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { Pool } = require('pg');

const exportDir = path.join(__dirname, 'export');
if (!fs.existsSync(exportDir)) fs.mkdirSync(exportDir, { recursive: true });

const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const filename = `fems_db_export_${timestamp}.sql`;
const filepath = path.join(exportDir, filename);
const latestPath = path.join(exportDir, 'fems_db_export_latest.sql');

const db = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || '5432',
  user: process.env.DB_USER || 'postgres',
  name: process.env.DB_NAME || 'fems_db',
  password: process.env.DB_PASSWORD || 'fems_password',
};

const escapeValue = (val) => {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  if (val instanceof Date) return `'${val.toISOString()}'`;
  if (typeof val === 'object') return `'${JSON.stringify(val).replace(/'/g, "''")}'`;
  if (typeof val === 'number') return String(val);
  return `'${String(val).replace(/'/g, "''")}'`;
};

const exportWithNode = async () => {
  const pool = new Pool({
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    database: db.name,
  });

  const lines = [
    '-- FEMS database export (Node.js fallback)',
    `-- Generated: ${new Date().toISOString()}`,
    `-- Database: ${db.name}`,
    '',
  ];

  const tablesResult = await pool.query(`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  `);

  for (const { tablename } of tablesResult.rows) {
    const rows = await pool.query(`SELECT * FROM "${tablename}" ORDER BY 1`);
    lines.push(`-- Table: ${tablename} (${rows.rowCount} rows)`);
    for (const row of rows.rows) {
      const cols = Object.keys(row);
      const values = cols.map((c) => escapeValue(row[c]));
      lines.push(`INSERT INTO "${tablename}" (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${values.join(', ')});`);
    }
    lines.push('');
  }

  await pool.end();
  const content = lines.join('\n');
  fs.writeFileSync(filepath, content, 'utf8');
  fs.writeFileSync(latestPath, content, 'utf8');
  console.log(`Database exported (Node fallback) to ${filepath}`);
  console.log(`Latest copy: ${latestPath}`);
};

const exportWithPgDump = () => {
  process.env.PGPASSWORD = db.password;
  execSync(
    `pg_dump -h ${db.host} -p ${db.port} -U ${db.user} -d ${db.name} -F p -f "${filepath}"`,
    { stdio: 'inherit' }
  );
  fs.copyFileSync(filepath, latestPath);
  console.log(`Database exported to ${filepath}`);
  console.log(`Latest copy: ${latestPath}`);
};

(async () => {
  try {
    exportWithPgDump();
  } catch {
    console.warn('pg_dump unavailable; falling back to Node.js export...');
    try {
      await exportWithNode();
    } catch (err) {
      console.error('Export failed. Ensure PostgreSQL is running and credentials in .env are correct.');
      console.error(err.message);
      process.exit(1);
    }
  }
})();
