const NOTIFICATION_SERVICE_URL =
  process.env.NOTIFICATION_SERVICE_URL ||
  `http://localhost:${process.env.NOTIFICATION_SERVICE_PORT || 3006}`;

const sendPasswordResetOtpEmail = async ({ firstName, email, otp, userId }) => {
  try {
    const response = await fetch(`${NOTIFICATION_SERVICE_URL}/notifications/email/password-reset-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Service-Key': process.env.INTERNAL_SERVICE_KEY || 'fems-internal-dev-key',
      },
      body: JSON.stringify({ firstName, email, otp, userId }),
    });

    if (!response.ok) {
      const body = await response.text();
      console.error(`[auth] Password reset OTP email failed for ${email}:`, response.status, body);
      return false;
    }

    console.log(`[auth] Password reset OTP email dispatched to ${email}`);
    return true;
  } catch (err) {
    console.error(`[auth] Password reset OTP email error for ${email}:`, err.message);
    return false;
  }
};

module.exports = { sendPasswordResetOtpEmail };
