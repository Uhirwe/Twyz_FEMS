/**
 * @swagger
 * /users:
 *   get:
 *     summary: List users (Admin)
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: Paginated user list
 *
 * /users/inspectors:
 *   post:
 *     summary: Create inspector (Admin)
 *     tags: [Users]
 *     responses:
 *       201:
 *         description: Inspector created
 *
 * /users/admins:
 *   post:
 *     summary: Create admin (Admin)
 *     tags: [Users]
 *     responses:
 *       201:
 *         description: Admin created
 *
 * /users/profile:
 *   put:
 *     summary: Update own profile
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: Profile updated
 *
 * /users/change-password:
 *   put:
 *     summary: Change own password
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: Password changed
 *
 * /users/{id}:
 *   get:
 *     summary: Get user by ID
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User details
 *   put:
 *     summary: Update user (Admin)
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: User updated
 *   delete:
 *     summary: Deactivate user (Admin)
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: User deactivated
 */
