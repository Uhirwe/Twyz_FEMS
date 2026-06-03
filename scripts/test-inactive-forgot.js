require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
});

(async () => {
  const email = 'estheruhirwe@gmail.com';
  await fetch('http://localhost:3000/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });

  const user = await pool.query('SELECT id, is_active FROM users WHERE email = $1', [email]);
  const otps = await pool.query(
    `SELECT COUNT(*) FROM password_reset_tokens
     WHERE user_id = $1 AND created_at > NOW() - INTERVAL '1 minute'`,
    [user.rows[0].id]
  );
  const emails = await pool.query(
    `SELECT COUNT(*) FROM email_logs
     WHERE recipient = $1 AND subject = 'FEMS Password Reset Code'
       AND created_at > NOW() - INTERVAL '1 minute'`,
    [email]
  );

  console.log('User active:', user.rows[0].is_active);
  console.log('New OTP records (last minute):', otps.rows[0].count);
  console.log('New email logs (last minute):', emails.rows[0].count);
  await pool.end();
})();
