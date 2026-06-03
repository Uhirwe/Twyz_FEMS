/**
 * @swagger
 * /reports/inventory:
 *   get:
 *     summary: Inventory report
 *     tags: [Reports]
 *     responses:
 *       200:
 *         description: Statistics
 *
 * /reports/inspections:
 *   get:
 *     summary: Inspection status report
 *     tags: [Reports]
 *     responses:
 *       200:
 *         description: Summary
 *
 * /reports/expired:
 *   get:
 *     summary: Expired extinguishers report
 *     tags: [Reports]
 *     responses:
 *       200:
 *         description: Expired and expiring soon
 *
 * /reports/maintenance:
 *   get:
 *     summary: Maintenance history report
 *     tags: [Reports]
 *     responses:
 *       200:
 *         description: Paginated history
 *
 * /reports/audit-logs:
 *   get:
 *     summary: System audit logs (Admin)
 *     tags: [Reports]
 *     responses:
 *       200:
 *         description: Paginated audit trail
 *
 * /reports/export/{format}/{report}:
 *   get:
 *     summary: Export report as PDF or CSV
 *     tags: [Reports]
 *     parameters:
 *       - in: path
 *         name: format
 *         required: true
 *         schema:
 *           type: string
 *           enum: [pdf, csv]
 *       - in: path
 *         name: report
 *         required: true
 *         schema:
 *           type: string
 *           enum: [inventory, inspections, expired, maintenance]
 *     responses:
 *       200:
 *         description: File download
 */
