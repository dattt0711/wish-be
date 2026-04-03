import { Router } from "express";
import multer from "multer";
import path from "path";
import { success, error, asyncHandler } from "../middleware/response";

const storage = multer.diskStorage({
  destination: path.join(process.cwd(), "public/uploads"),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".png";
    cb(null, `${Date.now()}${ext}`);
  },
});

const upload = multer({ storage });

const router = Router();

/**
 * @swagger
 * /api/upload:
 *   post:
 *     tags: [Upload]
 *     summary: Upload an image
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file]
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Upload result
 *       400:
 *         description: No file provided
 */
router.post("/", upload.single("file"), asyncHandler(async (req, res) => {
  if (!req.file) {
    return error(res, "No file provided", 400);
  }
  return success(res, { url: `/uploads/${req.file.filename}` }, 201);
}));

export default router;
