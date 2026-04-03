import { Router } from "express";
import db from "../db";
import { success, error, asyncHandler } from "../middleware/response";

const router = Router();

/**
 * @swagger
 * /api/categories:
 *   get:
 *     tags: [Categories]
 *     summary: Get all categories
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [wish, location]
 *         description: Filter by category type
 *     responses:
 *       200:
 *         description: List of categories
 */
router.get("/", asyncHandler(async (req, res) => {
  const { type } = req.query;
  if (type) {
    const categories = db.prepare("SELECT * FROM categories WHERE type = ? ORDER BY created_at DESC").all(type);
    return success(res, categories);
  }
  const categories = db.prepare("SELECT * FROM categories ORDER BY type, created_at DESC").all();
  return success(res, categories);
}));

/**
 * @swagger
 * /api/categories/{id}:
 *   get:
 *     tags: [Categories]
 *     summary: Get a category by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: A category
 *       404:
 *         description: Not found
 */
router.get("/:id", asyncHandler(async (req, res) => {
  const category = db.prepare("SELECT * FROM categories WHERE id = ?").get(req.params.id);
  if (!category) return error(res, "Not found", 404);
  return success(res, category);
}));

/**
 * @swagger
 * /api/categories:
 *   post:
 *     tags: [Categories]
 *     summary: Create a category
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, type]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Travel
 *               type:
 *                 type: string
 *                 enum: [wish, location]
 *                 example: wish
 *               emoji_img:
 *                 type: string
 *                 nullable: true
 *                 example: /uploads/travel.png
 *     responses:
 *       201:
 *         description: Created category
 *       400:
 *         description: Validation error
 *       409:
 *         description: Category name already exists for this type
 */
router.post("/", asyncHandler(async (req, res) => {
  const { name, type, emoji_img } = req.body;
  if (!name || !type) {
    return error(res, "name and type are required", 400);
  }
  if (!["wish", "location"].includes(type)) {
    return error(res, "type must be 'wish' or 'location'", 400);
  }

  const existing = db.prepare("SELECT id FROM categories WHERE name = ? AND type = ?").get(name, type);
  if (existing) {
    return error(res, `Category '${name}' already exists for type '${type}'`, 409);
  }

  const result = db
    .prepare("INSERT INTO categories (name, type, emoji_img) VALUES (?, ?, ?)")
    .run(name, type, emoji_img ?? null);
  const category = db.prepare("SELECT * FROM categories WHERE id = ?").get(result.lastInsertRowid);
  return success(res, category, 201);
}));

/**
 * @swagger
 * /api/categories/{id}:
 *   patch:
 *     tags: [Categories]
 *     summary: Update a category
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
 *               type:
 *                 type: string
 *                 enum: [wish, location]
 *               emoji_img:
 *                 type: string
 *                 nullable: true
 *     responses:
 *       200:
 *         description: Updated category
 *       404:
 *         description: Not found
 *       409:
 *         description: Category name already exists for this type
 */
router.patch("/:id", asyncHandler(async (req, res) => {
  const existing = db.prepare("SELECT * FROM categories WHERE id = ?").get(req.params.id) as any;
  if (!existing) return error(res, "Not found", 404);

  const fields: string[] = [];
  const values: unknown[] = [];
  for (const key of ["name", "type", "emoji_img"]) {
    if (req.body[key] !== undefined) {
      fields.push(`${key} = ?`);
      values.push(req.body[key]);
    }
  }
  if (fields.length === 0) return success(res, existing);

  if (req.body.type && !["wish", "location"].includes(req.body.type)) {
    return error(res, "type must be 'wish' or 'location'", 400);
  }

  const newName = req.body.name ?? existing.name;
  const newType = req.body.type ?? existing.type;
  const duplicate = db.prepare("SELECT id FROM categories WHERE name = ? AND type = ? AND id != ?").get(newName, newType, req.params.id);
  if (duplicate) {
    return error(res, `Category '${newName}' already exists for type '${newType}'`, 409);
  }

  fields.push("updated_at = datetime('now')");
  values.push(req.params.id);

  db.prepare(`UPDATE categories SET ${fields.join(", ")} WHERE id = ?`).run(...values);
  const category = db.prepare("SELECT * FROM categories WHERE id = ?").get(req.params.id);
  return success(res, category);
}));

/**
 * @swagger
 * /api/categories/{id}:
 *   delete:
 *     tags: [Categories]
 *     summary: Delete a category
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
  const result = db.prepare("DELETE FROM categories WHERE id = ?").run(req.params.id);
  if (result.changes === 0) return error(res, "Not found", 404);
  return success(res, null);
}));

export default router;
