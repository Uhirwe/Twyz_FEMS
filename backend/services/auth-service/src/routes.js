const express = require('express');
const {
  query,
  hashPassword,
  comparePassword,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  generateOtp,
  hashOtp,
  verifyOtp,
  getOtpExpiryDate,
  createAuditLog,
  authenticate,
} = require('@fems/shared');
const {
  registerSchema,
  loginSchema,
  refreshSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  resetPasswordSchema,
} = require('./validators');
const { sendPasswordResetOtpEmail } = require('./notify');

const router = express.Router();

const findValidOtpRecord = async (userId, otp) => {
  const result = await query(
    `SELECT * FROM password_reset_tokens
     WHERE user_id = $1 AND used = false AND expires_at > NOW()
     ORDER BY created_at DESC`,
    [userId]
  );

  for (const row of result.rows) {
    if (await verifyOtp(otp, row.otp_hash)) {
      return row;
    }
  }
  return null;
};

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, password]
 *             properties:
 *               firstName: { type: string }
 *               lastName: { type: string }
 *               email: { type: string, format: email }
 *               password: { type: string, format: password }
 *     responses:
 *       201:
 *         description: User registered successfully
 */
router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await query('SELECT id FROM users WHERE email = $1', [data.email.toLowerCase()]);
    if (existing.rows.length) {
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }

    const passwordHash = await hashPassword(data.password);
    const result = await query(
      `INSERT INTO users (first_name, last_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, 'user') RETURNING id, first_name, last_name, email, role, created_at`,
      [data.firstName, data.lastName, data.email.toLowerCase(), passwordHash]
    );

    const user = result.rows[0];
    await createAuditLog({ userId: user.id, action: 'CREATE', entityType: 'user', entityId: user.id, req });

    res.status(201).json({
      success: true,
      message: 'User registered successfully. Your account has been assigned the User role.',
      data: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role,
        createdAt: user.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: User login
 *     tags: [Authentication]
 *     security: []
 */
router.post('/login', async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const result = await query(
      'SELECT id, first_name, last_name, email, password_hash, role, is_active FROM users WHERE email = $1',
      [data.email.toLowerCase()]
    );

    if (!result.rows.length) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Account is deactivated.' });
    }

    const valid = await comparePassword(data.password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const tokenPayload = { id: user.id, email: user.email, role: user.role };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await query(
      'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, refreshToken, expiresAt]
    );

    await createAuditLog({ userId: user.id, action: 'LOGIN', req });

    res.json({
      success: true,
      message: 'Login successful.',
      data: {
        user: {
          id: user.id,
          firstName: user.first_name,
          lastName: user.last_name,
          email: user.email,
          role: user.role,
        },
        accessToken,
        refreshToken,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: User logout
 *     tags: [Authentication]
 */
router.post('/logout', authenticate, async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await query('UPDATE refresh_tokens SET revoked = true WHERE token = $1', [refreshToken]);
    }
    await createAuditLog({ userId: req.user.id, action: 'LOGOUT', req });
    res.json({ success: true, message: 'Logout successful.' });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const data = refreshSchema.parse(req.body);
    const decoded = verifyRefreshToken(data.refreshToken);

    const tokenResult = await query(
      'SELECT * FROM refresh_tokens WHERE token = $1 AND revoked = false AND expires_at > NOW()',
      [data.refreshToken]
    );

    if (!tokenResult.rows.length) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token.' });
    }

    const userResult = await query(
      'SELECT id, email, role FROM users WHERE id = $1 AND is_active = true',
      [decoded.id]
    );

    if (!userResult.rows.length) {
      return res.status(401).json({ success: false, message: 'User not found.' });
    }

    const user = userResult.rows[0];
    const accessToken = generateAccessToken(user);

    res.json({ success: true, data: { accessToken } });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const data = forgotPasswordSchema.parse(req.body);
    const result = await query(
      'SELECT id, first_name, email, is_active FROM users WHERE email = $1',
      [data.email.toLowerCase()]
    );

    if (result.rows.length && result.rows[0].is_active) {
      const user = result.rows[0];
      const otp = generateOtp();
      const otpHash = await hashOtp(otp);
      const expiresAt = getOtpExpiryDate();

      await query(
        'UPDATE password_reset_tokens SET used = true WHERE user_id = $1 AND used = false',
        [user.id]
      );
      await query(
        'INSERT INTO password_reset_tokens (user_id, otp_hash, expires_at) VALUES ($1, $2, $3)',
        [user.id, otpHash, expiresAt]
      );

      sendPasswordResetOtpEmail({
        firstName: user.first_name,
        email: user.email,
        otp,
        userId: user.id,
      }).catch((err) => {
        console.error(`[auth] Unexpected OTP email error for ${user.email}:`, err.message);
      });
    }

    res.json({
      success: true,
      message: 'If the email exists, a password reset code has been sent.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/verify-reset-otp', async (req, res, next) => {
  try {
    const data = verifyResetOtpSchema.parse(req.body);
    const userResult = await query(
      'SELECT id, is_active FROM users WHERE email = $1',
      [data.email.toLowerCase()]
    );

    if (!userResult.rows.length || !userResult.rows[0].is_active) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification code.' });
    }

    const otpRecord = await findValidOtpRecord(userResult.rows[0].id, data.otp);
    if (!otpRecord) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification code.' });
    }

    res.json({
      success: true,
      message: 'Verification code is valid. You may now set a new password.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const data = resetPasswordSchema.parse(req.body);
    const userResult = await query(
      'SELECT id, is_active FROM users WHERE email = $1',
      [data.email.toLowerCase()]
    );

    if (!userResult.rows.length || !userResult.rows[0].is_active) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification code.' });
    }

    const userId = userResult.rows[0].id;
    const otpRecord = await findValidOtpRecord(userId, data.otp);
    if (!otpRecord) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification code.' });
    }

    const passwordHash = await hashPassword(data.password);

    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, userId]);
    await query('UPDATE password_reset_tokens SET used = true WHERE id = $1', [otpRecord.id]);
    await query('UPDATE password_reset_tokens SET used = true WHERE user_id = $1 AND used = false', [userId]);
    await query('UPDATE refresh_tokens SET revoked = true WHERE user_id = $1', [userId]);

    await createAuditLog({
      userId,
      action: 'PASSWORD_RESET',
      entityType: 'user',
      entityId: userId,
      req,
    });

    res.json({
      success: true,
      message: 'Password reset successfully. You can now sign in with your new password.',
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, first_name, last_name, email, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    const user = result.rows[0];
    res.json({
      success: true,
      data: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role,
        createdAt: user.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
