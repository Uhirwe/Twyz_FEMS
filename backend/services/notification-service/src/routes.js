const express = require('express');
const { z } = require('zod');
const {
  query,
  authenticate,
  authorize,
  buildPagination,
  paginationMeta,
} = require('@fems/shared');
const { sendEmail, buildInspectorWelcomeEmail, buildPasswordResetOtpEmail } = require('./email');
const { verifyServiceKey } = require('./middleware');

const router = express.Router();

const mapRow = (n) => ({
  id: n.id,
  userId: n.user_id,
  message: n.message,
  status: n.status,
  type: n.type,
  relatedEntityType: n.related_entity_type,
  relatedEntityId: n.related_entity_id,
  dateCreated: n.date_created,
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status = '' } = req.query;
    const params = [req.user.id];
    let where = 'WHERE user_id = $1';

    if (status) {
      params.push(status);
      where += ` AND status = $${params.length}`;
    }

    const countResult = await query(`SELECT COUNT(*) FROM notifications ${where}`, params);
    const total = parseInt(countResult.rows[0].count, 10);
    const pagination = buildPagination(page, limit, total);

    params.push(pagination.limit, pagination.offset);
    const result = await query(
      `SELECT * FROM notifications ${where} ORDER BY date_created DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      success: true,
      data: result.rows.map(mapRow),
      pagination: paginationMeta(pagination),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/unread-count', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      "SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND status = 'unread'",
      [req.user.id]
    );
    res.json({ success: true, data: { count: parseInt(result.rows[0].count, 10) } });
  } catch (err) {
    next(err);
  }
});

router.put('/:id/read', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      "UPDATE notifications SET status = 'read' WHERE id = $1 AND user_id = $2 RETURNING *",
      [req.params.id, req.user.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    res.json({ success: true, data: mapRow(result.rows[0]) });
  } catch (err) {
    next(err);
  }
});

router.put('/read-all', authenticate, async (req, res, next) => {
  try {
    await query(
      "UPDATE notifications SET status = 'read' WHERE user_id = $1 AND status = 'unread'",
      [req.user.id]
    );
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
});

const inspectorWelcomeSchema = z.object({
  firstName: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(1),
  userId: z.string().uuid(),
});

router.post('/email/inspector-welcome', verifyServiceKey, async (req, res, next) => {
  try {
    const data = inspectorWelcomeSchema.parse(req.body);
    const loginUrl = process.env.APP_LOGIN_URL || 'http://localhost:5173/login';
    const { subject, text } = buildInspectorWelcomeEmail({
      firstName: data.firstName,
      email: data.email,
      password: data.password,
      loginUrl,
    });

    await sendEmail({
      recipient: data.email,
      subject,
      text,
      relatedEntityType: 'user',
      relatedEntityId: data.userId,
    });

    res.json({ success: true, message: 'Inspector welcome email sent.' });
  } catch (err) {
    console.error('Inspector welcome email failed:', err.message);
    next(err);
  }
});

const passwordResetOtpSchema = z.object({
  firstName: z.string().optional(),
  email: z.string().email(),
  otp: z.string().regex(/^\d{6}$/),
  userId: z.string().uuid(),
});

router.post('/email/password-reset-otp', verifyServiceKey, async (req, res, next) => {
  try {
    const data = passwordResetOtpSchema.parse(req.body);
    const loginUrl = process.env.APP_LOGIN_URL || 'http://localhost:5173/login';
    const expiresMinutes = parseInt(process.env.OTP_EXPIRES_MINUTES || '10', 10);
    const { subject, text } = buildPasswordResetOtpEmail({
      firstName: data.firstName,
      otp: data.otp,
      expiresMinutes,
      loginUrl,
    });

    await sendEmail({
      recipient: data.email,
      subject,
      text,
      relatedEntityType: 'password_reset',
      relatedEntityId: data.userId,
    });

    res.json({ success: true, message: 'Password reset OTP email sent.' });
  } catch (err) {
    console.error('Password reset OTP email failed:', err.message);
    next(err);
  }
});

const reportIssueSchema = z.object({
  extinguisherId: z.string().uuid(),
  description: z.string().min(10).max(2000),
});

router.post('/report-issue', authenticate, authorize('user'), async (req, res, next) => {
  try {
    const data = reportIssueSchema.parse(req.body);

    const extResult = await query(
      'SELECT id, serial_number, location FROM fire_extinguishers WHERE id = $1',
      [data.extinguisherId]
    );
    if (!extResult.rows.length) {
      return res.status(404).json({ success: false, message: 'Fire extinguisher not found.' });
    }

    const ext = extResult.rows[0];
    const reportResult = await query(
      `INSERT INTO issue_reports (user_id, extinguisher_id, description)
       VALUES ($1, $2, $3) RETURNING id`,
      [req.user.id, data.extinguisherId, data.description]
    );

    const admins = await query("SELECT id FROM users WHERE role = 'admin' AND is_active = true");
    const message = `Issue reported for extinguisher ${ext.serial_number} (${ext.location}): ${data.description}`;

    for (const admin of admins.rows) {
      await query(
        `INSERT INTO notifications (user_id, message, type, related_entity_type, related_entity_id)
         VALUES ($1, $2, 'alert', 'issue_report', $3)`,
        [admin.id, message, reportResult.rows[0].id]
      );
    }

    res.status(201).json({
      success: true,
      message: 'Issue reported successfully. An administrator will review it.',
      data: { id: reportResult.rows[0].id },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/email-logs', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const countResult = await query('SELECT COUNT(*) FROM email_logs');
    const total = parseInt(countResult.rows[0].count, 10);
    const pagination = buildPagination(page, limit, total);

    const result = await query(
      `SELECT id, recipient, subject, status, error_message, created_at
       FROM email_logs ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
      [pagination.limit, pagination.offset]
    );

    res.json({
      success: true,
      data: result.rows.map((row) => ({
        id: row.id,
        recipient: row.recipient,
        subject: row.subject,
        status: row.status,
        errorMessage: row.error_message,
        createdAt: row.created_at,
      })),
      pagination: paginationMeta(pagination),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
