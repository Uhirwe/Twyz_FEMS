require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

async function test() {
  const user = {
    firstName: 'Hope',
    email: 'hopeuhirwe@gmail.com',
    otp: '654321',
    userId: 'bd0616c1-e0fe-4f36-9165-42fdda1b2057',
  };

  const response = await fetch('http://localhost:3006/notifications/email/password-reset-otp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Service-Key': process.env.INTERNAL_SERVICE_KEY || 'fems-internal-dev-key',
    },
    body: JSON.stringify(user),
  });

  const text = await response.text();
  console.log('Status:', response.status);
  console.log('Body:', text);
}

test().catch((err) => console.error(err.message));
