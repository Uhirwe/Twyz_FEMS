require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
});

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const email = process.argv[2] || 'hopeuhirwe@gmail.com';
  console.log('Requesting OTP for', email);

  const res = await fetch('http://localhost:3000/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  console.log('API response:', res.status, await res.text());

  for (let i = 0; i < 10; i += 1) {
    await sleep(1000);
    const logs = await pool.query(
      `SELECT recipient, subject, status, error_message, created_at
       FROM email_logs
       WHERE recipient = $1 AND subject = 'FEMS Password Reset Code'
       ORDER BY created_at DESC LIMIT 1`,
      [email]
    );
    if (logs.rows.length) {
      console.log('Email log found after', i + 1, 's:', logs.rows[0]);
      await pool.end();
      return;
    }
    console.log('Waiting for email log...', i + 1);
  }

  console.log('NO email log created within 10 seconds.');
  await pool.end();
}

main().catch(async (err) => {
  console.error(err);
  await pool.end();
  process.exit(1);
});
