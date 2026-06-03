const express = require('express');
const { z } = require('zod');
const {
  query,
  hashPassword,
  comparePassword,
  authenticate,
  authorize,
  createAuditLog,
  buildPagination,
  paginationMeta,
} = require('@fems/shared');
const { sendInspectorWelcomeEmail } = require('./notify');

const router = express.Router();

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[0-9]/, 'Password must contain a number');

const updateProfileSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

const adminUpdateUserSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  isActive: z.boolean().optional(),
});

const createStaffSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email(),
  password: passwordSchema,
});

const mapUser = (u) => ({
  id: u.id,
  firstName: u.first_name,
  lastName: u.last_name,
  email: u.email,
  role: u.role,
  isActive: u.is_active,
  createdAt: u.created_at,
  updatedAt: u.updated_at,
});

const createStaffAccount = async (req, res, next, role) => {
  try {
    const data = createStaffSchema.parse(req.body);
    const existing = await query('SELECT id FROM users WHERE email = $1', [data.email.toLowerCase()]);
    if (existing.rows.length) {
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }

    const passwordHash = await hashPassword(data.password);
    const result = await query(
      `INSERT INTO users (first_name, last_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, first_name, last_name, email, role, is_active, created_at, updated_at`,
      [data.firstName, data.lastName, data.email.toLowerCase(), passwordHash, role]
    );

    const user = result.rows[0];
    await createAuditLog({
      userId: req.user.id,
      action: 'CREATE',
      entityType: 'user',
      entityId: user.id,
      details: { role, email: user.email },
      req,
    });

    if (role === 'inspector') {
      const plainPassword = data.password;
      setImmediate(() => {
        sendInspectorWelcomeEmail({
          firstName: user.first_name,
          email: user.email,
          password: plainPassword,
          userId: user.id,
        });
      });
    }

    const label = role === 'admin' ? 'Admin' : 'Inspector';
    res.status(201).json({
      success: true,
      message:
        role === 'inspector'
          ? 'Inspector account created successfully. Login credentials will be emailed to the inspector.'
          : `${label} account created successfully.`,
      data: mapUser(user),
    });
  } catch (err) {
    next(err);
  }
};

router.get('/', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = '', role = '' } = req.query;
    const params = [];
    let where = 'WHERE 1=1';

    if (search) {
      params.push(`%${search}%`);
      where += ` AND (first_name ILIKE $${params.length} OR last_name ILIKE $${params.length} OR email ILIKE $${params.length})`;
    }
    if (role) {
      params.push(role);
      where += ` AND role = $${params.length}`;
    }

    const countResult = await query(`SELECT COUNT(*) FROM users ${where}`, params);
    const total = parseInt(countResult.rows[0].count, 10);
    const pagination = buildPagination(page, limit, total);

    params.push(pagination.limit, pagination.offset);
    const result = await query(
      `SELECT id, first_name, last_name, email, role, is_active, created_at, updated_at
       FROM users ${where}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      success: true,
      data: result.rows.map(mapUser),
      pagination: paginationMeta(pagination),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/inspectors', authenticate, authorize('admin'), (req, res, next) =>
  createStaffAccount(req, res, next, 'inspector')
);

router.post('/admins', authenticate, authorize('admin'), (req, res, next) =>
  createStaffAccount(req, res, next, 'admin')
);

router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const data = updateProfileSchema.parse(req.body);
    const updates = [];
    const params = [];
    let idx = 1;

    if (data.firstName) {
      updates.push(`first_name = $${idx++}`);
      params.push(data.firstName);
    }
    if (data.lastName) {
      updates.push(`last_name = $${idx++}`);
      params.push(data.lastName);
    }
    if (data.email) {
      const existing = await query('SELECT id FROM users WHERE email = $1 AND id != $2', [
        data.email.toLowerCase(),
        req.user.id,
      ]);
      if (existing.rows.length) {
        return res.status(409).json({ success: false, message: 'Email already in use.' });
      }
      updates.push(`email = $${idx++}`);
      params.push(data.email.toLowerCase());
    }

    if (!updates.length) {
      return res.status(400).json({ success: false, message: 'No fields to update.' });
    }

    params.push(req.user.id);
    const result = await query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $${idx} RETURNING id, first_name, last_name, email, role`,
      params
    );

    await createAuditLog({
      userId: req.user.id,
      action: 'UPDATE',
      entityType: 'user',
      entityId: req.user.id,
      details: data,
      req,
    });

    const u = result.rows[0];
    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: {
        id: u.id,
        firstName: u.first_name,
        lastName: u.last_name,
        email: u.email,
        role: u.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.put('/change-password', authenticate, async (req, res, next) => {
  try {
    const data = changePasswordSchema.parse(req.body);
    const result = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const valid = await comparePassword(data.currentPassword, result.rows[0].password_hash);

    if (!valid) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    const passwordHash = await hashPassword(data.newPassword);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, req.user.id]);
    await query('UPDATE refresh_tokens SET revoked = true WHERE user_id = $1', [req.user.id]);

    await createAuditLog({
      userId: req.user.id,
      action: 'PASSWORD_CHANGE',
      entityType: 'user',
      entityId: req.user.id,
      req,
    });

    res.json({ success: true, message: 'Password changed successfully.' });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const result = await query(
      'SELECT id, first_name, last_name, email, role, is_active, created_at FROM users WHERE id = $1',
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const u = result.rows[0];
    res.json({
      success: true,
      data: {
        id: u.id,
        firstName: u.first_name,
        lastName: u.last_name,
        email: u.email,
        role: u.role,
        isActive: u.is_active,
        createdAt: u.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const data = adminUpdateUserSchema.parse(req.body);
    const updates = [];
    const params = [];
    let idx = 1;

    if (data.firstName) {
      updates.push(`first_name = $${idx++}`);
      params.push(data.firstName);
    }
    if (data.lastName) {
      updates.push(`last_name = $${idx++}`);
      params.push(data.lastName);
    }
    if (data.email) {
      updates.push(`email = $${idx++}`);
      params.push(data.email.toLowerCase());
    }
    if (data.isActive !== undefined) {
      updates.push(`is_active = $${idx++}`);
      params.push(data.isActive);
    }

    if (!updates.length) {
      return res.status(400).json({ success: false, message: 'No fields to update.' });
    }

    params.push(req.params.id);
    const result = await query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $${idx} RETURNING id, first_name, last_name, email, role, is_active`,
      params
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    await createAuditLog({
      userId: req.user.id,
      action: 'UPDATE',
      entityType: 'user',
      entityId: req.params.id,
      details: data,
      req,
    });

    const u = result.rows[0];
    res.json({
      success: true,
      message: 'User updated successfully.',
      data: mapUser(u),
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot deactivate your own account.' });
    }

    const target = await query('SELECT role FROM users WHERE id = $1', [req.params.id]);
    if (!target.rows.length) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const result = await query(
      'UPDATE users SET is_active = false WHERE id = $1 RETURNING id',
      [req.params.id]
    );

    await createAuditLog({
      userId: req.user.id,
      action: 'DELETE',
      entityType: 'user',
      entityId: req.params.id,
      req,
    });

    res.json({ success: true, message: 'User deactivated successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
