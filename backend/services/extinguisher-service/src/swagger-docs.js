/**
 * @swagger
 * /extinguishers/meta:
 *   get:
 *     summary: Get type and size options
 *     tags: [Fire Extinguishers]
 *     responses:
 *       200:
 *         description: Metadata
 *
 * /extinguishers:
 *   get:
 *     summary: List fire extinguishers
 *     tags: [Fire Extinguishers]
 *     responses:
 *       200:
 *         description: Paginated list
 *   post:
 *     summary: Register extinguisher (Admin)
 *     tags: [Fire Extinguishers]
 *     responses:
 *       201:
 *         description: Created
 *
 * /extinguishers/{id}:
 *   get:
 *     summary: Get extinguisher by ID
 *     tags: [Fire Extinguishers]
 *     responses:
 *       200:
 *         description: Details
 *   put:
 *     summary: Update extinguisher (Admin)
 *     tags: [Fire Extinguishers]
 *     responses:
 *       200:
 *         description: Updated
 *   delete:
 *     summary: Delete extinguisher (Admin)
 *     tags: [Fire Extinguishers]
 *     responses:
 *       200:
 *         description: Deleted
 *
 * /extinguishers/{id}/report-issue:
 *   post:
 *     summary: Report issue (User)
 *     tags: [Fire Extinguishers]
 *     responses:
 *       201:
 *         description: Issue reported
 */
