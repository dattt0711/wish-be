import { Router } from "express";
import db from "../db";
import { success, error, asyncHandler } from "../middleware/response";

const router = Router();

/**
 * @swagger
 * /api/wishes:
 *   get:
 *     tags: [Wishes]
 *     summary: Get all wishes
 *     parameters:
 *       - in: query
 *         name: owner
 *         schema:
 *           type: string
 *         description: Filter by owner
 *       - in: query
 *         name: category_id
 *         schema:
 *           type: integer
 *         description: Filter by category
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, granted, declined]
 *         description: Filter by status
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by wish name
 *     responses:
 *       200:
 *         description: List of wishes
 */
router.get("/", asyncHandler(async (req, res) => {
  let sql = "SELECT w.*, c.name as category_name, c.emoji_img as category_emoji FROM wishes w LEFT JOIN categories c ON w.category_id = c.id";
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (req.query.owner) {
    conditions.push("w.owner = ?");
    params.push(req.query.owner);
  }
  if (req.query.category_id) {
    conditions.push("w.category_id = ?");
    params.push(req.query.category_id);
  }
  if (req.query.status) {
    conditions.push("w.status = ?");
    params.push(req.query.status);
  }
  if (req.query.search) {
    conditions.push("w.name LIKE ?");
    params.push(`%${req.query.search}%`);
  }

  if (conditions.length > 0) {
    sql += " WHERE " + conditions.join(" AND ");
  }
  sql += " ORDER BY w.created_at DESC";

  const wishes = db.prepare(sql).all(...params);
  return success(res, wishes);
}));

/**
 * @swagger
 * /api/wishes/{id}:
 *   get:
 *     tags: [Wishes]
 *     summary: Get a wish by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: A wish
 *       404:
 *         description: Not found
 */
router.get("/:id", asyncHandler(async (req, res) => {
  const wish = db.prepare("SELECT w.*, c.name as category_name, c.emoji_img as category_emoji FROM wishes w LEFT JOIN categories c ON w.category_id = c.id WHERE w.id = ?").get(req.params.id);
  if (!wish) return error(res, "Not found", 404);
  return success(res, wish);
}));

/**
 * @swagger
 * /api/wishes:
 *   post:
 *     tags: [Wishes]
 *     summary: Create a wish
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, category_id, owner]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Visit Japan
 *               description:
 *                 type: string
 *                 nullable: true
 *                 example: Travel to Tokyo
 *               image_url:
 *                 type: string
 *                 nullable: true
 *                 example: /uploads/123.png
 *               category_id:
 *                 type: integer
 *                 example: 1
 *               owner:
 *                 type: string
 *                 example: duckie
 *     responses:
 *       201:
 *         description: Created wish
 *       400:
 *         description: Validation error
 */
router.post("/", asyncHandler(async (req, res) => {
  const { name, description, image_url, category_id, owner } = req.body;
  if (!name || !category_id || !owner) {
    return error(res, "name, category_id, and owner are required", 400);
  }

  const category = db.prepare("SELECT id FROM categories WHERE id = ?").get(category_id);
  if (!category) {
    return error(res, "Category not found", 400);
  }

  const result = db
    .prepare("INSERT INTO wishes (name, description, image_url, category_id, owner) VALUES (?, ?, ?, ?, ?)")
    .run(name, description ?? null, image_url ?? null, category_id, owner);
  const wish = db.prepare("SELECT w.*, c.name as category_name, c.emoji_img as category_emoji FROM wishes w LEFT JOIN categories c ON w.category_id = c.id WHERE w.id = ?").get(result.lastInsertRowid);
  return success(res, wish, 201);
}));

/**
 * @swagger
 * /api/wishes/{id}:
 *   patch:
 *     tags: [Wishes]
 *     summary: Update a wish
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *                 nullable: true
 *               image_url:
 *                 type: string
 *                 nullable: true
 *               category_id:
 *                 type: integer
 *               owner:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [pending, granted, declined]
 *     responses:
 *       200:
 *         description: Updated wish
 *       404:
 *         description: Not found
 */
router.patch("/:id", asyncHandler(async (req, res) => {
  const existing = db.prepare("SELECT * FROM wishes WHERE id = ?").get(req.params.id);
  if (!existing) return error(res, "Not found", 404);

  if (req.body.category_id !== undefined) {
    const category = db.prepare("SELECT id FROM categories WHERE id = ?").get(req.body.category_id);
    if (!category) return error(res, "Category not found", 400);
  }

  const fields: string[] = [];
  const values: unknown[] = [];
  for (const key of ["name", "description", "image_url", "category_id", "owner", "status"]) {
    if (req.body[key] !== undefined) {
      fields.push(`${key} = ?`);
      values.push(req.body[key]);
    }
  }
  if (fields.length === 0) return success(res, existing);

  fields.push("updated_at = datetime('now')");
  values.push(req.params.id);

  db.prepare(`UPDATE wishes SET ${fields.join(", ")} WHERE id = ?`).run(...values);
  const wish = db.prepare("SELECT w.*, c.name as category_name, c.emoji_img as category_emoji FROM wishes w LEFT JOIN categories c ON w.category_id = c.id WHERE w.id = ?").get(req.params.id);
  return success(res, wish);
}));

/**
 * @swagger
 * /api/wishes/{id}/complete:
 *   patch:
 *     tags: [Wishes]
 *     summary: Complete a wish
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Completed wish
 *       404:
 *         description: Not found
 *       400:
 *         description: Wish already completed
 */
router.patch("/:id/complete", asyncHandler(async (req, res) => {
  const existing = db.prepare("SELECT * FROM wishes WHERE id = ?").get(req.params.id) as any;
  if (!existing) return error(res, "Not found", 404);
  if (existing.status === "granted") return error(res, "Wish already completed", 400);

  db.prepare("UPDATE wishes SET status = 'granted', updated_at = datetime('now') WHERE id = ?").run(req.params.id);
  const wish = db.prepare("SELECT w.*, c.name as category_name, c.emoji_img as category_emoji FROM wishes w LEFT JOIN categories c ON w.category_id = c.id WHERE w.id = ?").get(req.params.id);
  return success(res, wish);
}));

/**
 * @swagger
 * /api/wishes/{id}:
 *   delete:
 *     tags: [Wishes]
 *     summary: Delete a wish
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Deleted
 *       404:
 *         description: Not found
 */
router.delete("/:id", asyncHandler(async (req, res) => {
  const result = db.prepare("DELETE FROM wishes WHERE id = ?").run(req.params.id);
  if (result.changes === 0) return error(res, "Not found", 404);
  return success(res, null);
}));

export default router;
