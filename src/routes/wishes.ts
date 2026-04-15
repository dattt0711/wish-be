import { Router } from "express";
import { Wish, Category } from "../db";
import { success, error, asyncHandler } from "../middleware/response";
import { formatDoc, formatDocs } from "../lib/format";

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
 *           type: string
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
  const filter: any = {};
  if (req.query.owner) filter.owner = req.query.owner;
  if (req.query.category_id) filter.category_id = req.query.category_id;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) filter.name = { $regex: req.query.search, $options: "i" };

  const wishes = await Wish.find(filter).populate("category_id").sort({ status: -1, created_at: -1 });
  return success(res, formatDocs(wishes));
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
 *           type: string
 *     responses:
 *       200:
 *         description: A wish
 *       404:
 *         description: Not found
 */
router.get("/:id", asyncHandler(async (req, res) => {
  const wish = await Wish.findById(req.params.id).populate("category_id");
  if (!wish) return error(res, "Not found", 404);
  return success(res, formatDoc(wish));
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
 *               budget:
 *                 type: number
 *                 nullable: true
 *                 example: 500000
 *               category_id:
 *                 type: string
 *                 example: 60d5ec49f1b2c72b7c8e4a1b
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
  const { name, description, image_url, budget, category_id, owner } = req.body;
  if (!name || !category_id || !owner) {
    return error(res, "name, category_id, and owner are required", 400);
  }

  const category = await Category.findById(category_id);
  if (!category) return error(res, "Category not found", 400);

  const wish = await Wish.create({
    name, description: description ?? null, image_url: image_url ?? null, budget: budget ?? null, category_id, owner,
  });
  const populated = await wish.populate("category_id");
  return success(res, formatDoc(populated), 201);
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
 *           type: string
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
 *               budget:
 *                 type: number
 *                 nullable: true
 *               category_id:
 *                 type: string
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
  const existing = await Wish.findById(req.params.id);
  if (!existing) return error(res, "Not found", 404);

  if (req.body.category_id) {
    const category = await Category.findById(req.body.category_id);
    if (!category) return error(res, "Category not found", 400);
  }

  const updates: any = {};
  for (const key of ["name", "description", "image_url", "budget", "category_id", "owner", "status"]) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }
  if (Object.keys(updates).length === 0) {
    const pop = await existing.populate("category_id");
    return success(res, formatDoc(pop));
  }

  const wish = await Wish.findByIdAndUpdate(req.params.id, updates, { new: true }).populate("category_id");
  return success(res, formatDoc(wish));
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
 *           type: string
 *     responses:
 *       200:
 *         description: Completed wish
 *       404:
 *         description: Not found
 *       400:
 *         description: Wish already completed
 */
router.patch("/:id/complete", asyncHandler(async (req, res) => {
  const existing = await Wish.findById(req.params.id);
  if (!existing) return error(res, "Not found", 404);
  if (String(existing.status) === "granted") return error(res, "Wish already completed", 400);

  const wish = await Wish.findByIdAndUpdate(req.params.id, { status: "granted" }, { new: true }).populate("category_id");
  return success(res, formatDoc(wish));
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
 *           type: string
 *     responses:
 *       200:
 *         description: Deleted
 *       404:
 *         description: Not found
 */
router.delete("/:id", asyncHandler(async (req, res) => {
  const result = await Wish.findByIdAndDelete(req.params.id);
  if (!result) return error(res, "Not found", 404);
  return success(res, null);
}));

export default router;
