import { Router } from "express";
import { Location, Category } from "../db";
import { success, error, asyncHandler } from "../middleware/response";
import { formatDoc, formatDocs } from "../lib/format";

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
 *           type: string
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
  const filter: any = {};
  if (req.query.proposed_by) filter.proposed_by = req.query.proposed_by;
  if (req.query.category_id) filter.category_id = req.query.category_id;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) filter.name = { $regex: req.query.search, $options: "i" };

  const locations = await Location.find(filter).populate("category_id").sort({ created_at: -1 });
  return success(res, formatDocs(locations));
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
 *           type: string
 *     responses:
 *       200:
 *         description: A location
 *       404:
 *         description: Not found
 */
router.get("/:id", asyncHandler(async (req, res) => {
  const location = await Location.findById(req.params.id).populate("category_id");
  if (!location) return error(res, "Not found", 404);
  return success(res, formatDoc(location));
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
 *                 type: string
 *                 example: 60d5ec49f1b2c72b7c8e4a1b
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

  const category = await Category.findById(category_id);
  if (!category) return error(res, "Category not found", 400);

  const location = await Location.create({
    name, category_id, address: address ?? null, proposed_by, note: note ?? null, location_img: location_img ?? null,
  });
  const populated = await location.populate("category_id");
  return success(res, formatDoc(populated), 201);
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
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               category_id:
 *                 type: string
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
  const existing = await Location.findById(req.params.id);
  if (!existing) return error(res, "Not found", 404);

  if (req.body.category_id) {
    const category = await Category.findById(req.body.category_id);
    if (!category) return error(res, "Category not found", 400);
  }

  const updates: any = {};
  for (const key of ["name", "category_id", "address", "proposed_by", "note", "location_img", "status"]) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }
  if (Object.keys(updates).length === 0) {
    const pop = await existing.populate("category_id");
    return success(res, formatDoc(pop));
  }

  const location = await Location.findByIdAndUpdate(req.params.id, updates, { new: true }).populate("category_id");
  return success(res, formatDoc(location));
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
 *           type: string
 *     responses:
 *       200:
 *         description: Visited location
 *       400:
 *         description: Already visited
 *       404:
 *         description: Not found
 */
router.patch("/:id/visit", asyncHandler(async (req, res) => {
  const existing = await Location.findById(req.params.id);
  if (!existing) return error(res, "Not found", 404);
  if (String(existing.status) === "visited") return error(res, "Location already visited", 400);

  const location = await Location.findByIdAndUpdate(req.params.id, { status: "visited" }, { new: true }).populate("category_id");
  return success(res, formatDoc(location));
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
 *           type: string
 *     responses:
 *       200:
 *         description: Deleted
 *       404:
 *         description: Not found
 */
router.delete("/:id", asyncHandler(async (req, res) => {
  const result = await Location.findByIdAndDelete(req.params.id);
  if (!result) return error(res, "Not found", 404);
  return success(res, null);
}));

export default router;
