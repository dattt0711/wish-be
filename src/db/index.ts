import mongoose from "mongoose";

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/wishes";

export async function connectDB() {
  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB");
  await seed();
}

// --- Schemas ---

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    type: { type: String, required: true, enum: ["wish", "location"] },
    emoji_img: { type: String, default: null },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);
categorySchema.index({ name: 1, type: 1 }, { unique: true });

const wishSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, default: null },
    image_url: { type: String, default: null },
    budget: { type: Number, default: null },
    category_id: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    owner: { type: String, required: true },
    status: { type: String, default: "pending", enum: ["pending", "granted", "declined"] },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

const locationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category_id: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    address: { type: String, default: null },
    proposed_by: { type: String, required: true },
    note: { type: String, default: null },
    location_img: { type: String, default: null },
    status: { type: String, default: "pending", enum: ["pending", "visited", "skipped"] },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

export const Category = mongoose.model("Category", categorySchema);
export const Wish = mongoose.model("Wish", wishSchema);
export const Location = mongoose.model("Location", locationSchema);

// --- Seed ---

async function seed() {
  const wishCount = await Category.countDocuments({ type: "wish" });
  if (wishCount === 0) {
    await Category.insertMany([
      { name: "Restaurants", type: "wish", emoji_img: "/seed_data/restaurant.png" },
      { name: "Travel", type: "wish", emoji_img: "/seed_data/travel.png" },
      { name: "Movies", type: "wish", emoji_img: "/seed_data/movie.png" },
      { name: "Shopping", type: "wish", emoji_img: "/seed_data/shopping.png" },
      { name: "Activities", type: "wish", emoji_img: "/seed_data/activities.png" },
      { name: "Books", type: "wish", emoji_img: "/seed_data/books.png" },
      { name: "Home", type: "wish", emoji_img: "/seed_data/home.png" },
      { name: "Fitness", type: "wish", emoji_img: "/seed_data/fitness.png" },
    ]);
    console.log("Seeded wish categories");
  }

  const locCount = await Category.countDocuments({ type: "location" });
  if (locCount === 0) {
    await Category.insertMany([
      { name: "Travel", type: "location", emoji_img: "/seed_data/travel.png" },
      { name: "Small Trip", type: "location", emoji_img: "/seed_data/map.png" },
    ]);
    console.log("Seeded location categories");
  }
}
