/**
 * @swagger
 * /notifications:
 *   get:
 *     summary: List user notifications
 *     tags: [Notifications]
 *     responses:
 *       200:
 *         description: Paginated notifications
 *
 * /notifications/unread-count:
 *   get:
 *     summary: Unread notification count
 *     tags: [Notifications]
 *     responses:
 *       200:
 *         description: Count
 *
 * /notifications/{id}/read:
 *   put:
 *     summary: Mark notification read
 *     tags: [Notifications]
 *     responses:
 *       200:
 *         description: Updated
 *
 * /notifications/read-all:
 *   put:
 *     summary: Mark all notifications read
 *     tags: [Notifications]
 *     responses:
 *       200:
 *         description: Updated
 *
 * /notifications/email-logs:
 *   get:
 *     summary: Email delivery logs (Admin)
 *     tags: [Notifications]
 *     responses:
 *       200:
 *         description: Paginated email logs
 */
