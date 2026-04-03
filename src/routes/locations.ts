import { Router } from "express";
import db from "../db";
import { success, error, asyncHandler } from "../middleware/response";

const router = Router();

/**
 * @swagger
 * /api/locations:
 *   get:
 *     tags: [Locations]
 *     summary: Get all locations
 *     parameters:
 *       - in: query
 *         name: proposed_by
 *         schema:
 *           type: string
 *         description: Filter by proposed_by
 *       - in: query
 *         name: category_id
 *         schema:
 *           type: integer
 *         description: Filter by category
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, visited, skipped]
 *         description: Filter by status
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by location name
 *     responses:
 *       200:
 *         description: List of locations
 */
router.get("/", asyncHandler(async (req, res) => {
  let sql = "SELECT l.*, c.name as category_name, c.emoji_img as category_emoji FROM locations l LEFT JOIN categories c ON l.category_id = c.id";
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (req.query.proposed_by) {
    conditions.push("l.proposed_by = ?");
    params.push(req.query.proposed_by);
  }
  if (req.query.category_id) {
    conditions.push("l.category_id = ?");
    params.push(req.query.category_id);
  }
  if (req.query.status) {
    conditions.push("l.status = ?");
    params.push(req.query.status);
  }
  if (req.query.search) {
    conditions.push("l.name LIKE ?");
    params.push(`%${req.query.search}%`);
  }

  if (conditions.length > 0) {
    sql += " WHERE " + conditions.join(" AND ");
  }
  sql += " ORDER BY l.created_at DESC";

  const locations = db.prepare(sql).all(...params);
  return success(res, locations);
}));

/**
 * @swagger
 * /api/locations/{id}:
 *   get:
 *     tags: [Locations]
 *     summary: Get a location by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: A location
 *       404:
 *         description: Not found
 */
router.get("/:id", asyncHandler(async (req, res) => {
  const location = db.prepare("SELECT l.*, c.name as category_name, c.emoji_img as category_emoji FROM locations l LEFT JOIN categories c ON l.category_id = c.id WHERE l.id = ?").get(req.params.id);
  if (!location) return error(res, "Not found", 404);
  return success(res, location);
}));

/**
 * @swagger
 * /api/locations:
 *   post:
 *     tags: [Locations]
 *     summary: Create a location
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, category_id, proposed_by]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Cafe Sunset
 *               category_id:
 *                 type: integer
 *                 example: 1
 *               address:
 *                 type: string
 *                 nullable: true
 *                 example: 123 Main St
 *               proposed_by:
 *                 type: string
 *                 example: duckie
 *               note:
 *                 type: string
 *                 nullable: true
 *                 example: Great coffee
 *               location_img:
 *                 type: string
 *                 nullable: true
 *                 example: /uploads/cafe.png
 *     responses:
 *       201:
 *         description: Created location
 *       400:
 *         description: Validation error
 */
router.post("/", asyncHandler(async (req, res) => {
  const { name, category_id, address, proposed_by, note, location_img } = req.body;
  if (!name || !category_id || !proposed_by) {
    return error(res, "name, category_id, and proposed_by are required", 400);
  }

  const category = db.prepare("SELECT id FROM categories WHERE id = ?").get(category_id);
  if (!category) return error(res, "Category not found", 400);

  const result = db
    .prepare("INSERT INTO locations (name, category_id, address, proposed_by, note, location_img) VALUES (?, ?, ?, ?, ?, ?)")
    .run(name, category_id, address ?? null, proposed_by, note ?? null, location_img ?? null);
  const location = db.prepare("SELECT l.*, c.name as category_name, c.emoji_img as category_emoji FROM locations l LEFT JOIN categories c ON l.category_id = c.id WHERE l.id = ?").get(result.lastInsertRowid);
  return success(res, location, 201);
}));

/**
 * @swagger
 * /api/locations/{id}:
 *   patch:
 *     tags: [Locations]
 *     summary: Update a location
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
 *               category_id:
 *                 type: integer
 *               address:
 *                 type: string
 *                 nullable: true
 *               proposed_by:
 *                 type: string
 *               note:
 *                 type: string
 *                 nullable: true
 *               location_img:
 *                 type: string
 *                 nullable: true
 *               status:
 *                 type: string
 *                 enum: [pending, visited, skipped]
 *     responses:
 *       200:
 *         description: Updated location
 *       404:
 *         description: Not found
 */
router.patch("/:id", asyncHandler(async (req, res) => {
  const existing = db.prepare("SELECT * FROM locations WHERE id = ?").get(req.params.id);
  if (!existing) return error(res, "Not found", 404);

  if (req.body.category_id !== undefined) {
    const category = db.prepare("SELECT id FROM categories WHERE id = ?").get(req.body.category_id);
    if (!category) return error(res, "Category not found", 400);
  }

  const fields: string[] = [];
  const values: unknown[] = [];
  for (const key of ["name", "category_id", "address", "proposed_by", "note", "location_img", "status"]) {
    if (req.body[key] !== undefined) {
      fields.push(`${key} = ?`);
      values.push(req.body[key]);
    }
  }
  if (fields.length === 0) return success(res, existing);

  fields.push("updated_at = datetime('now')");
  values.push(req.params.id);

  db.prepare(`UPDATE locations SET ${fields.join(", ")} WHERE id = ?`).run(...values);
  const location = db.prepare("SELECT l.*, c.name as category_name, c.emoji_img as category_emoji FROM locations l LEFT JOIN categories c ON l.category_id = c.id WHERE l.id = ?").get(req.params.id);
  return success(res, location);
}));

/**
 * @swagger
 * /api/locations/{id}/visit:
 *   patch:
 *     tags: [Locations]
 *     summary: Mark a location as visited
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Visited location
 *       400:
 *         description: Already visited
 *       404:
 *         description: Not found
 */
router.patch("/:id/visit", asyncHandler(async (req, res) => {
  const existing = db.prepare("SELECT * FROM locations WHERE id = ?").get(req.params.id) as any;
  if (!existing) return error(res, "Not found", 404);
  if (existing.status === "visited") return error(res, "Location already visited", 400);

  db.prepare("UPDATE locations SET status = 'visited', updated_at = datetime('now') WHERE id = ?").run(req.params.id);
  const location = db.prepare("SELECT l.*, c.name as category_name, c.emoji_img as category_emoji FROM locations l LEFT JOIN categories c ON l.category_id = c.id WHERE l.id = ?").get(req.params.id);
  return success(res, location);
}));

/**
 * @swagger
 * /api/locations/{id}:
 *   delete:
 *     tags: [Locations]
 *     summary: Delete a location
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
  const result = db.prepare("DELETE FROM locations WHERE id = ?").run(req.params.id);
  if (result.changes === 0) return error(res, "Not found", 404);
  return success(res, null);
}));

export default router;
