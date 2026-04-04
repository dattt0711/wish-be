import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./swagger";
import { connectDB } from "./db";
import wishesRouter from "./routes/wishes";
import uploadRouter from "./routes/upload";
import categoriesRouter from "./routes/categories";
import locationsRouter from "./routes/locations";
import { errorHandler } from "./middleware/response";

const app = express();
const PORT = process.env.PORT || 3003;

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(process.cwd(), "public/uploads")));
app.use("/seed_data", express.static(path.join(process.cwd(), "public/seed_data")));

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use("/api/wishes", wishesRouter);
app.use("/api/upload", uploadRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/locations", locationsRouter);

app.get("/api/doc", (_req, res) => {
  res.json(swaggerSpec);
});

app.get("/", (_req, res) => {
  res.json({ message: "Wishes API", docs: "/api-docs" });
});

app.use(errorHandler);

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Swagger UI: http://localhost:${PORT}/api-docs`);
  });
}).catch((err) => {
  console.error("Failed to connect to MongoDB:", err);
  process.exit(1);
});

export default app;
