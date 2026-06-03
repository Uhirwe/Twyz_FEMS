const express = require('express');
const { z } = require('zod');
const {
  query,
  authenticate,
  authorize,
  createAuditLog,
  buildPagination,
  paginationMeta,
} = require('@fems/shared');

const router = express.Router();

const TYPES = ['Water', 'CO2', 'Foam', 'Dry Chemical'];
const SIZES = ['2.5 lbs', '5 lbs', '9 lbs', '12 lbs'];

const extinguisherSchema = z.object({
  serialNumber: z.string().min(1).max(100),
  location: z.string().min(1).max(255),
  type: z.enum(['Water', 'CO2', 'Foam', 'Dry Chemical']),
  size: z.enum(['2.5 lbs', '5 lbs', '9 lbs', '12 lbs']),
  installationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const reportIssueSchema = z.object({
  description: z.string().min(10).max(2000),
});

const mapRow = (r) => ({
  id: r.id,
  serialNumber: r.serial_number,
  location: r.location,
  type: r.type,
  size: r.size,
  installationDate: r.installation_date,
  expiryDate: r.expiry_date,
  status: r.status,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const inspectorAssignedClause = (paramIndex) =>
  ` AND id IN (SELECT DISTINCT extinguisher_id FROM inspections WHERE inspector_id = $${paramIndex})`;

router.get('/meta', authenticate, (_req, res) => {
  res.json({ success: true, data: { types: TYPES, sizes: SIZES } });
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = '', type = '', size = '', status = '' } = req.query;
    const params = [];
    let where = 'WHERE 1=1';

    if (req.user.role === 'inspector') {
      params.push(req.user.id);
      where += inspectorAssignedClause(params.length);
    }

    if (search) {
      params.push(`%${search}%`);
      where += ` AND (serial_number ILIKE $${params.length} OR location ILIKE $${params.length})`;
    }
    if (type) {
      params.push(type);
      where += ` AND type = $${params.length}`;
    }
    if (size) {
      params.push(size);
      where += ` AND size = $${params.length}`;
    }
    if (status) {
      params.push(status);
      where += ` AND status = $${params.length}`;
    }

    const countResult = await query(`SELECT COUNT(*) FROM fire_extinguishers ${where}`, params);
    const total = parseInt(countResult.rows[0].count, 10);
    const pagination = buildPagination(page, limit, total);

    params.push(pagination.limit, pagination.offset);
    const result = await query(
      `SELECT * FROM fire_extinguishers ${where} ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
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

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const params = [req.params.id];
    let queryText = 'SELECT * FROM fire_extinguishers WHERE id = $1';

    if (req.user.role === 'inspector') {
      params.push(req.user.id);
      queryText += inspectorAssignedClause(2);
    }

    const result = await query(queryText, params);
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Fire extinguisher not found.' });
    }
    res.json({ success: true, data: mapRow(result.rows[0]) });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const data = extinguisherSchema.parse(req.body);
    const result = await query(
      `INSERT INTO fire_extinguishers (serial_number, location, type, size, installation_date, expiry_date, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        data.serialNumber,
        data.location,
        data.type,
        data.size,
        data.installationDate,
        data.expiryDate,
        req.user.id,
      ]
    );

    await createAuditLog({
      userId: req.user.id,
      action: 'CREATE',
      entityType: 'fire_extinguisher',
      entityId: result.rows[0].id,
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Fire extinguisher registered successfully.',
      data: mapRow(result.rows[0]),
    });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const data = extinguisherSchema.partial().parse(req.body);
    const updates = [];
    const params = [];
    let idx = 1;

    const fieldMap = {
      serialNumber: 'serial_number',
      location: 'location',
      type: 'type',
      size: 'size',
      installationDate: 'installation_date',
      expiryDate: 'expiry_date',
    };

    for (const [key, col] of Object.entries(fieldMap)) {
      if (data[key] !== undefined) {
        updates.push(`${col} = $${idx++}`);
        params.push(data[key]);
      }
    }

    if (!updates.length) {
      return res.status(400).json({ success: false, message: 'No fields to update.' });
    }

    params.push(req.params.id);
    const result = await query(
      `UPDATE fire_extinguishers SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
      params
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Fire extinguisher not found.' });
    }

    await createAuditLog({
      userId: req.user.id,
      action: 'UPDATE',
      entityType: 'fire_extinguisher',
      entityId: req.params.id,
      req,
    });

    res.json({
      success: true,
      message: 'Fire extinguisher updated successfully.',
      data: mapRow(result.rows[0]),
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const result = await query(
      'DELETE FROM fire_extinguishers WHERE id = $1 RETURNING id',
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Fire extinguisher not found.' });
    }

    await createAuditLog({
      userId: req.user.id,
      action: 'DELETE',
      entityType: 'fire_extinguisher',
      entityId: req.params.id,
      req,
    });

    res.json({ success: true, message: 'Fire extinguisher deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/report-issue', authenticate, authorize('user'), async (req, res, next) => {
  try {
    const data = reportIssueSchema.parse(req.body);
    const extResult = await query('SELECT id FROM fire_extinguishers WHERE id = $1', [req.params.id]);
    if (!extResult.rows.length) {
      return res.status(404).json({ success: false, message: 'Fire extinguisher not found.' });
    }

    const reportResult = await query(
      `INSERT INTO issue_reports (user_id, extinguisher_id, description)
       VALUES ($1, $2, $3) RETURNING id`,
      [req.user.id, req.params.id, data.description]
    );

    const ext = await query('SELECT serial_number, location FROM fire_extinguishers WHERE id = $1', [
      req.params.id,
    ]);
    const admins = await query("SELECT id FROM users WHERE role = 'admin' AND is_active = true");
    const message = `Issue reported for extinguisher ${ext.rows[0].serial_number} (${ext.rows[0].location}): ${data.description}`;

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

module.exports = router;
