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

const adminScheduleSchema = z.object({
  extinguisherId: z.string().uuid(),
  inspectorId: z.string().uuid(),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  scheduledTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  notes: z.string().optional(),
});

const userRequestSchema = z.object({
  extinguisherId: z.string().uuid(),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  scheduledTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).optional(),
  notes: z.string().min(5, 'Please describe the inspection request.'),
});

const updateSchema = z.object({
  status: z.enum(['pending', 'completed', 'cancelled', 'upcoming']).optional(),
  notes: z.string().optional(),
  completedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  inspectorId: z.string().uuid().optional(),
});

const mapRow = (r) => ({
  id: r.id,
  extinguisherId: r.extinguisher_id,
  serialNumber: r.serial_number,
  location: r.location,
  inspectorId: r.inspector_id,
  inspectorName: r.inspector_name || 'Unassigned',
  scheduledDate: r.scheduled_date,
  scheduledTime: r.scheduled_time,
  completedDate: r.completed_date,
  status: r.status,
  notes: r.notes,
  createdAt: r.created_at,
});

const baseQuery = `
  SELECT i.*, fe.serial_number, fe.location,
         CASE
           WHEN u.id IS NULL THEN 'Unassigned'
           ELSE u.first_name || ' ' || u.last_name
         END AS inspector_name
  FROM inspections i
  JOIN fire_extinguishers fe ON fe.id = i.extinguisher_id
  LEFT JOIN users u ON u.id = i.inspector_id
`;

const createNotification = async (userId, message, type = 'info', entityType = 'inspection', entityId = null) => {
  await query(
    `INSERT INTO notifications (user_id, message, type, related_entity_type, related_entity_id)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, message, type, entityType, entityId]
  );
};

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status = '', extinguisherId = '' } = req.query;
    const params = [];
    let where = 'WHERE 1=1';

    if (status) {
      params.push(status);
      where += ` AND i.status = $${params.length}`;
    }
    if (extinguisherId) {
      params.push(extinguisherId);
      where += ` AND i.extinguisher_id = $${params.length}`;
    }

    if (req.user.role === 'inspector') {
      params.push(req.user.id);
      where += ` AND i.inspector_id = $${params.length}`;
    } else if (req.user.role === 'user') {
      params.push(req.user.id);
      where += ` AND i.created_by = $${params.length}`;
    }

    const countResult = await query(`SELECT COUNT(*) FROM inspections i ${where}`, params);
    const total = parseInt(countResult.rows[0].count, 10);
    const pagination = buildPagination(page, limit, total);

    params.push(pagination.limit, pagination.offset);
    const result = await query(
      `${baseQuery} ${where} ORDER BY i.scheduled_date DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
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
    let where = 'WHERE i.id = $1';

    if (req.user.role === 'inspector') {
      params.push(req.user.id);
      where += ` AND i.inspector_id = $${params.length}`;
    } else if (req.user.role === 'user') {
      params.push(req.user.id);
      where += ` AND i.created_by = $${params.length}`;
    }

    const result = await query(`${baseQuery} ${where}`, params);
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Inspection not found.' });
    }
    res.json({ success: true, data: mapRow(result.rows[0]) });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, async (req, res, next) => {
  try {
    if (req.user.role === 'inspector') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const extResult = await query('SELECT id, serial_number FROM fire_extinguishers WHERE id = $1', [
      req.body.extinguisherId,
    ]);
    if (!extResult.rows.length) {
      return res.status(404).json({ success: false, message: 'Fire extinguisher not found.' });
    }

    let insertValues;
    let message;

    if (req.user.role === 'admin') {
      const data = adminScheduleSchema.parse(req.body);

      const inspResult = await query(
        "SELECT id FROM users WHERE id = $1 AND role = 'inspector' AND is_active = true",
        [data.inspectorId]
      );
      if (!inspResult.rows.length) {
        return res.status(400).json({ success: false, message: 'Invalid inspector.' });
      }

      insertValues = [
        data.extinguisherId,
        data.inspectorId,
        data.scheduledDate,
        data.scheduledTime,
        'upcoming',
        data.notes || null,
        req.user.id,
      ];
      message = 'Inspection scheduled successfully.';
    } else if (req.user.role === 'user') {
      const data = userRequestSchema.parse(req.body);
      const today = new Date().toISOString().slice(0, 10);

      insertValues = [
        data.extinguisherId,
        null,
        data.scheduledDate || today,
        data.scheduledTime || '09:00',
        'pending',
        data.notes,
        req.user.id,
      ];
      message = 'Inspection request submitted successfully.';
    } else {
      return res.status(403).json({ error: 'Access denied' });
    }

    const result = await query(
      `INSERT INTO inspections (extinguisher_id, inspector_id, scheduled_date, scheduled_time, status, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      insertValues
    );

    const inspection = result.rows[0];
    const serial = extResult.rows[0].serial_number;

    if (req.user.role === 'admin' && insertValues[1]) {
      await createNotification(
        insertValues[1],
        `New inspection scheduled for extinguisher ${serial} on ${insertValues[2]}`,
        'alert',
        'inspection',
        inspection.id
      );
    }

    if (req.user.role === 'user') {
      const admins = await query("SELECT id FROM users WHERE role = 'admin' AND is_active = true");
      for (const admin of admins.rows) {
        await createNotification(
          admin.id,
          `Inspection requested for extinguisher ${serial}: ${insertValues[5]}`,
          'alert',
          'inspection',
          inspection.id
        );
      }
    }

    await createAuditLog({
      userId: req.user.id,
      action: 'INSPECTION',
      entityType: 'inspection',
      entityId: inspection.id,
      details: req.body,
      req,
    });

    res.status(201).json({
      success: true,
      message,
      data: mapRow({ ...inspection, serial_number: serial, location: '', inspector_name: null }),
    });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authenticate, authorize('admin', 'inspector'), async (req, res, next) => {
  try {
    const existing = await query('SELECT inspector_id, status FROM inspections WHERE id = $1', [req.params.id]);
    if (!existing.rows.length) {
      return res.status(404).json({ success: false, message: 'Inspection not found.' });
    }

    if (req.user.role === 'inspector' && existing.rows[0].inspector_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const data = updateSchema.parse(req.body);
    const updates = [];
    const params = [];
    let idx = 1;

    if (data.status) {
      updates.push(`status = $${idx++}`);
      params.push(data.status);
    }
    if (data.notes !== undefined) {
      updates.push(`notes = $${idx++}`);
      params.push(data.notes);
    }
    if (data.completedDate) {
      updates.push(`completed_date = $${idx++}`);
      params.push(data.completedDate);
    }
    if (data.inspectorId && req.user.role === 'admin') {
      const inspResult = await query(
        "SELECT id FROM users WHERE id = $1 AND role = 'inspector' AND is_active = true",
        [data.inspectorId]
      );
      if (!inspResult.rows.length) {
        return res.status(400).json({ success: false, message: 'Invalid inspector.' });
      }
      updates.push(`inspector_id = $${idx++}`);
      params.push(data.inspectorId);
      if (!data.status) {
        updates.push(`status = $${idx++}`);
        params.push('upcoming');
      }
    }

    if (!updates.length) {
      return res.status(400).json({ success: false, message: 'No fields to update.' });
    }

    params.push(req.params.id);
    const result = await query(
      `UPDATE inspections SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
      params
    );

    await createAuditLog({
      userId: req.user.id,
      action: 'UPDATE',
      entityType: 'inspection',
      entityId: req.params.id,
      req,
    });

    res.json({
      success: true,
      message: 'Inspection updated successfully.',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
