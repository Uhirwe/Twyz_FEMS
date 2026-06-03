const nodemailer = require('nodemailer');
const { query } = require('@fems/shared');

let transporter;

const normalizeSmtpPass = (value) => (value || '').replace(/\s/g, '');

const resolveFromAddress = () => {
  const configured = process.env.SMTP_FROM;
  const user = process.env.SMTP_USER;
  if (configured && !configured.includes('fems.local') && !configured.includes('noreply@')) {
    return configured;
  }
  if (user) return `FEMS <${user}>`;
  return 'FEMS <noreply@fems.local>';
};

const getTransporter = () => {
  if (transporter) return transporter;

  if (process.env.SMTP_HOST) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER
        ? {
            user: process.env.SMTP_USER,
            pass: normalizeSmtpPass(process.env.SMTP_PASS),
          }
        : undefined,
    });
    console.log(`[email] SMTP enabled via ${process.env.SMTP_HOST} as ${process.env.SMTP_USER}`);
  } else {
    transporter = nodemailer.createTransport({ jsonTransport: true });
    console.warn('[email] SMTP_HOST not set — emails are logged to console only (dev mode).');
  }

  return transporter;
};

const logEmail = async ({ recipient, subject, status, errorMessage, relatedEntityType, relatedEntityId }) => {
  await query(
    `INSERT INTO email_logs (recipient, subject, status, error_message, related_entity_type, related_entity_id)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [recipient, subject, status, errorMessage || null, relatedEntityType || null, relatedEntityId || null]
  );
};

const sendEmail = async ({ recipient, subject, text, html, relatedEntityType, relatedEntityId }) => {
  const from = resolveFromAddress();
  const usingSmtp = Boolean(process.env.SMTP_HOST);

  try {
    const info = await getTransporter().sendMail({ from, to: recipient, subject, text, html });
    await logEmail({
      recipient,
      subject,
      status: 'sent',
      relatedEntityType,
      relatedEntityId,
    });

    if (!usingSmtp) {
      console.log(`[email:dev] ${subject} -> ${recipient}`);
      if (info.message) console.log(info.message.toString());
    } else {
      console.log(`[email:smtp] ${subject} -> ${recipient} (messageId: ${info.messageId || 'n/a'})`);
    }

    return { success: true };
  } catch (err) {
    console.error(`[email:error] Failed to send to ${recipient}:`, err.message);
    await logEmail({
      recipient,
      subject,
      status: 'failed',
      errorMessage: err.message,
      relatedEntityType,
      relatedEntityId,
    });
    throw err;
  }
};

const buildInspectorWelcomeEmail = ({ firstName, email, password, loginUrl }) => {
  const subject = 'Welcome to Fire Extinguisher Management System';
  const text = `Hello ${firstName},

You have been registered as an INSPECTOR in the Fire Extinguisher Management System.

Your account details:
Email: ${email}
Password: ${password}

Role: INSPECTOR

Please log in and change your password immediately.

Login URL: ${loginUrl}`;

  return { subject, text };
};

const buildPasswordResetOtpEmail = ({ firstName, otp, expiresMinutes, loginUrl }) => {
  const subject = 'FEMS Password Reset Code';
  const text = `Hello ${firstName || 'there'},

You requested to reset your password for the Fire Extinguisher Management System.

Your one-time verification code is: ${otp}

This code expires in ${expiresMinutes} minutes and can only be used once.

If you did not request a password reset, please ignore this email.

Login URL: ${loginUrl}`;

  return { subject, text };
};

module.exports = { sendEmail, buildInspectorWelcomeEmail, buildPasswordResetOtpEmail };
