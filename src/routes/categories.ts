import { Router } from "express";
import { Category } from "../db";
import { success, error, asyncHandler } from "../middleware/response";
import { formatDoc, formatDocs } from "../lib/format";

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
  const filter: any = {};
  if (req.query.type) filter.type = req.query.type;
  const categories = await Category.find(filter).sort({ type: 1, created_at: -1 });
  return success(res, formatDocs(categories));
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
 *           type: string
 *     responses:
 *       200:
 *         description: A category
 *       404:
 *         description: Not found
 */
router.get("/:id", asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) return error(res, "Not found", 404);
  return success(res, formatDoc(category));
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

  const existing = await Category.findOne({ name, type });
  if (existing) {
    return error(res, `Category '${name}' already exists for type '${type}'`, 409);
  }

  const category = await Category.create({ name, type, emoji_img: emoji_img ?? null });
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
 *           type: string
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
  const existing = await Category.findById(req.params.id);
  if (!existing) return error(res, "Not found", 404);

  if (req.body.type && !["wish", "location"].includes(req.body.type)) {
    return error(res, "type must be 'wish' or 'location'", 400);
  }

  const newName = req.body.name ?? existing.name;
  const newType = req.body.type ?? existing.type;
  const duplicate = await Category.findOne({ name: newName, type: newType, _id: { $ne: req.params.id } });
  if (duplicate) {
    return error(res, `Category '${newName}' already exists for type '${newType}'`, 409);
  }

  const updates: any = {};
  for (const key of ["name", "type", "emoji_img"]) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }
  if (Object.keys(updates).length === 0) return success(res, formatDoc(existing));

  const category = await Category.findByIdAndUpdate(req.params.id, updates, { new: true });
  return success(res, formatDoc(category));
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
 *           type: string
 *     responses:
 *       200:
 *         description: Deleted
 *       404:
 *         description: Not found
 */
router.delete("/:id", asyncHandler(async (req, res) => {
  const result = await Category.findByIdAndDelete(req.params.id);
  if (!result) return error(res, "Not found", 404);
  return success(res, null);
}));

export default router;
