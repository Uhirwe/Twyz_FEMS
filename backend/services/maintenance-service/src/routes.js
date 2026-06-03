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

const maintenanceSchema = z.object({
  extinguisherId: z.string().uuid(),
  actionTaken: z.string().min(1),
  dateOfAction: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  conditionsNoted: z.string().optional(),
});

const mapRow = (r) => ({
  id: r.id,
  extinguisherId: r.extinguisher_id,
  serialNumber: r.serial_number,
  location: r.location,
  inspectorId: r.inspector_id,
  inspectorName: r.inspector_name,
  actionTaken: r.action_taken,
  dateOfAction: r.date_of_action,
  conditionsNoted: r.conditions_noted,
  createdAt: r.created_at,
});

const baseQuery = `
  SELECT m.*, fe.serial_number, fe.location,
         u.first_name || ' ' || u.last_name AS inspector_name
  FROM maintenance_records m
  JOIN fire_extinguishers fe ON fe.id = m.extinguisher_id
  JOIN users u ON u.id = m.inspector_id
`;

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { page = 1, limit = 10, extinguisherId = '', inspectorId = '' } = req.query;
    const params = [];
    let where = 'WHERE 1=1';

    if (extinguisherId) {
      params.push(extinguisherId);
      where += ` AND m.extinguisher_id = $${params.length}`;
    }
    if (inspectorId) {
      params.push(inspectorId);
      where += ` AND m.inspector_id = $${params.length}`;
    }

    if (req.user.role === 'inspector') {
      params.push(req.user.id);
      where += ` AND m.inspector_id = $${params.length}`;
    }

    const countResult = await query(`SELECT COUNT(*) FROM maintenance_records m ${where}`, params);
    const total = parseInt(countResult.rows[0].count, 10);
    const pagination = buildPagination(page, limit, total);

    params.push(pagination.limit, pagination.offset);
    const result = await query(
      `${baseQuery} ${where} ORDER BY m.date_of_action DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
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
    const result = await query(`${baseQuery} WHERE m.id = $1`, [req.params.id]);
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Maintenance record not found.' });
    }
    res.json({ success: true, data: mapRow(result.rows[0]) });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('admin', 'inspector'), async (req, res, next) => {
  try {
    const data = maintenanceSchema.parse(req.body);

    const extResult = await query('SELECT id FROM fire_extinguishers WHERE id = $1', [data.extinguisherId]);
    if (!extResult.rows.length) {
      return res.status(404).json({ success: false, message: 'Fire extinguisher not found.' });
    }

    if (req.user.role === 'inspector') {
      const assigned = await query(
        'SELECT 1 FROM inspections WHERE extinguisher_id = $1 AND inspector_id = $2 LIMIT 1',
        [data.extinguisherId, req.user.id]
      );
      if (!assigned.rows.length) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    const result = await query(
      `INSERT INTO maintenance_records (extinguisher_id, inspector_id, action_taken, date_of_action, conditions_noted)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [
        data.extinguisherId,
        req.user.id,
        data.actionTaken,
        data.dateOfAction,
        data.conditionsNoted || null,
      ]
    );

    await createAuditLog({
      userId: req.user.id,
      action: 'MAINTENANCE',
      entityType: 'maintenance',
      entityId: result.rows[0].id,
      details: data,
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Maintenance record added successfully.',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
