/**
 * @swagger
 * /inspections:
 *   get:
 *     summary: List inspections
 *     tags: [Inspections]
 *     responses:
 *       200:
 *         description: Paginated list
 *   post:
 *     summary: Schedule or request inspection
 *     tags: [Inspections]
 *     responses:
 *       201:
 *         description: Created
 *
 * /inspections/{id}:
 *   get:
 *     summary: Get inspection by ID
 *     tags: [Inspections]
 *     responses:
 *       200:
 *         description: Details
 *   put:
 *     summary: Update inspection
 *     tags: [Inspections]
 *     responses:
 *       200:
 *         description: Updated
 */
