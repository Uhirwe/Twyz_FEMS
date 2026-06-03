const NOTIFICATION_SERVICE_URL =
  process.env.NOTIFICATION_SERVICE_URL ||
  `http://localhost:${process.env.NOTIFICATION_SERVICE_PORT || 3006}`;

const sendInspectorWelcomeEmail = async ({ firstName, email, password, userId }) => {
  try {
    const response = await fetch(`${NOTIFICATION_SERVICE_URL}/notifications/email/inspector-welcome`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Service-Key': process.env.INTERNAL_SERVICE_KEY || 'fems-internal-dev-key',
      },
      body: JSON.stringify({ firstName, email, password, userId }),
    });

    if (!response.ok) {
      const body = await response.text();
      console.error('Inspector welcome email request failed:', response.status, body);
    }
  } catch (err) {
    console.error('Inspector welcome email request error:', err.message);
  }
};

module.exports = { sendInspectorWelcomeEmail };
