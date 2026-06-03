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
  const otps = await pool.query(
    'SELECT user_id, used, expires_at, created_at FROM password_reset_tokens ORDER BY created_at DESC LIMIT 5'
  );
  const emails = await pool.query(
    'SELECT recipient, subject, status, error_message, created_at FROM email_logs ORDER BY created_at DESC LIMIT 8'
  );
  console.log('Recent OTP records:', otps.rows);
  console.log('Recent email logs:', emails.rows);
  await pool.end();
})();
