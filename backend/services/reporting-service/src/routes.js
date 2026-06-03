const express = require('express');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const {
  query,
  authenticate,
  authorize,
  createAuditLog,
  buildPagination,
  paginationMeta,
} = require('@fems/shared');

const router = express.Router();
const EXPORTS_DIR = path.join(__dirname, '../../../exports');

if (!fs.existsSync(EXPORTS_DIR)) {
  fs.mkdirSync(EXPORTS_DIR, { recursive: true });
}

const toCsv = (rows, headers) => {
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(','));
  }
  return lines.join('\n');
};

router.get('/inventory', authenticate, authorize('admin', 'inspector'), async (req, res, next) => {
  try {
    const { period = 'daily' } = req.query;
    let dateFilter = "created_at >= CURRENT_DATE";
    if (period === 'monthly') dateFilter = "created_at >= DATE_TRUNC('month', CURRENT_DATE)";
    if (period === 'yearly') dateFilter = "created_at >= DATE_TRUNC('year', CURRENT_DATE)";

    const totalResult = await query('SELECT COUNT(*) as total FROM fire_extinguishers');
    const periodResult = await query(`SELECT COUNT(*) as total FROM fire_extinguishers WHERE ${dateFilter}`);
    const byType = await query(
      'SELECT type, COUNT(*) as count FROM fire_extinguishers GROUP BY type ORDER BY type'
    );
    const bySize = await query(
      'SELECT size, COUNT(*) as count FROM fire_extinguishers GROUP BY size ORDER BY size'
    );

    res.json({
      success: true,
      data: {
        period,
        totalInStock: parseInt(totalResult.rows[0].total, 10),
        addedInPeriod: parseInt(periodResult.rows[0].total, 10),
        byType: byType.rows,
        bySize: bySize.rows,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/inspections', authenticate, authorize('admin', 'inspector'), async (req, res, next) => {
  try {
    const pending = await query("SELECT COUNT(*) FROM inspections WHERE status = 'pending'");
    const completed = await query("SELECT COUNT(*) FROM inspections WHERE status = 'completed'");
    const upcoming = await query("SELECT COUNT(*) FROM inspections WHERE status = 'upcoming'");

    const { page = 1, limit = 10, status = '' } = req.query;
    const params = [];
    let where = 'WHERE 1=1';
    if (status) {
      params.push(status);
      where += ` AND i.status = $${params.length}`;
    }

    const countResult = await query(`SELECT COUNT(*) FROM inspections i ${where}`, params);
    const total = parseInt(countResult.rows[0].count, 10);
    const pagination = buildPagination(page, limit, total);

    params.push(pagination.limit, pagination.offset);
    const list = await query(
      `SELECT i.*, fe.serial_number, u.first_name || ' ' || u.last_name as inspector
       FROM inspections i
       JOIN fire_extinguishers fe ON fe.id = i.extinguisher_id
       JOIN users u ON u.id = i.inspector_id
       ${where} ORDER BY i.scheduled_date DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      success: true,
      data: {
        summary: {
          pending: parseInt(pending.rows[0].count, 10),
          completed: parseInt(completed.rows[0].count, 10),
          upcoming: parseInt(upcoming.rows[0].count, 10),
        },
        inspections: list.rows,
        pagination: paginationMeta(pagination),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/expired', authenticate, async (req, res, next) => {
  try {
    const expired = await query(
      'SELECT * FROM fire_extinguishers WHERE expiry_date < CURRENT_DATE ORDER BY expiry_date'
    );
    const expiringSoon = await query(
      `SELECT * FROM fire_extinguishers
       WHERE expiry_date >= CURRENT_DATE AND expiry_date <= CURRENT_DATE + INTERVAL '90 days'
       ORDER BY expiry_date`
    );

    res.json({
      success: true,
      data: {
        expired: expired.rows,
        expiringSoon: expiringSoon.rows,
        expiredCount: expired.rows.length,
        expiringSoonCount: expiringSoon.rows.length,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/maintenance', authenticate, authorize('admin', 'inspector'), async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const countResult = await query('SELECT COUNT(*) FROM maintenance_records');
    const total = parseInt(countResult.rows[0].count, 10);
    const pagination = buildPagination(page, limit, total);

    const result = await query(
      `SELECT m.*, fe.serial_number, fe.location,
              u.first_name || ' ' || u.last_name as inspector_name
       FROM maintenance_records m
       JOIN fire_extinguishers fe ON fe.id = m.extinguisher_id
       JOIN users u ON u.id = m.inspector_id
       ORDER BY m.date_of_action DESC
       LIMIT $1 OFFSET $2`,
      [pagination.limit, pagination.offset]
    );

    res.json({
      success: true,
      data: result.rows,
      pagination: paginationMeta(pagination),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const countResult = await query('SELECT COUNT(*) FROM audit_logs');
    const total = parseInt(countResult.rows[0].count, 10);
    const pagination = buildPagination(page, limit, total);

    const result = await query(
      `SELECT al.*, u.first_name || ' ' || u.last_name as user_name
       FROM audit_logs al LEFT JOIN users u ON u.id = al.user_id
       ORDER BY al.created_at DESC LIMIT $1 OFFSET $2`,
      [pagination.limit, pagination.offset]
    );

    res.json({
      success: true,
      data: result.rows,
      pagination: paginationMeta(pagination),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/export/:type/:report', authenticate, authorize('admin', 'inspector'), async (req, res, next) => {
  try {
    const { type, report } = req.params;
    const format = type.toLowerCase();
    let data = [];
    let title = report;

    if (report === 'inventory') {
      const result = await query('SELECT serial_number, location, type, size, installation_date, expiry_date, status FROM fire_extinguishers ORDER BY serial_number');
      data = result.rows.map((r) => ({
        serialNumber: r.serial_number,
        location: r.location,
        type: r.type,
        size: r.size,
        installationDate: r.installation_date,
        expiryDate: r.expiry_date,
        status: r.status,
      }));
    } else if (report === 'inspections') {
      const result = await query(
        `SELECT fe.serial_number, i.scheduled_date, i.scheduled_time, i.status, i.completed_date,
                u.first_name || ' ' || u.last_name as inspector
         FROM inspections i
         JOIN fire_extinguishers fe ON fe.id = i.extinguisher_id
         JOIN users u ON u.id = i.inspector_id ORDER BY i.scheduled_date DESC`
      );
      data = result.rows;
    } else if (report === 'expired') {
      const result = await query(
        'SELECT serial_number, location, type, size, expiry_date FROM fire_extinguishers WHERE expiry_date < CURRENT_DATE ORDER BY expiry_date'
      );
      data = result.rows.map((r) => ({
        serialNumber: r.serial_number,
        location: r.location,
        type: r.type,
        size: r.size,
        expiryDate: r.expiry_date,
      }));
    } else if (report === 'maintenance') {
      const result = await query(
        `SELECT fe.serial_number, m.action_taken, m.date_of_action, m.conditions_noted,
                u.first_name || ' ' || u.last_name as inspector
         FROM maintenance_records m
         JOIN fire_extinguishers fe ON fe.id = m.extinguisher_id
         JOIN users u ON u.id = m.inspector_id ORDER BY m.date_of_action DESC`
      );
      data = result.rows;
    } else {
      return res.status(400).json({ success: false, message: 'Invalid report type.' });
    }

    await createAuditLog({
      userId: req.user.id,
      action: 'REPORT',
      entityType: report,
      details: { format },
      req,
    });

    if (format === 'csv') {
      const headers = Object.keys(data[0] || {});
      const csv = toCsv(data, headers);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${report}-report.csv"`);
      return res.send(csv);
    }

    if (format === 'pdf') {
      const doc = new PDFDocument();
      const filename = `${report}-report-${Date.now()}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      doc.pipe(res);
      doc.fontSize(20).text(`FEMS ${title.charAt(0).toUpperCase() + title.slice(1)} Report`, { align: 'center' });
      doc.moveDown();
      doc.fontSize(10).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
      doc.moveDown();

      for (const row of data) {
        doc.fontSize(9).text(JSON.stringify(row, null, 2));
        doc.moveDown(0.5);
      }
      doc.end();
      return;
    }

    res.status(400).json({ success: false, message: 'Format must be csv or pdf.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
