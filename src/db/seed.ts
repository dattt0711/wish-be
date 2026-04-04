import { connectDB, Category } from "./index";

async function seed() {
  await connectDB();

  const wishCategories = [
    { name: "Restaurants", type: "wish", emoji_img: "/seed_data/restaurant.png" },
    { name: "Travel", type: "wish", emoji_img: "/seed_data/travel.png" },
    { name: "Movies", type: "wish", emoji_img: "/seed_data/movie.png" },
    { name: "Shopping", type: "wish", emoji_img: "/seed_data/shopping.png" },
    { name: "Activities", type: "wish", emoji_img: "/seed_data/activities.png" },
    { name: "Books", type: "wish", emoji_img: "/seed_data/books.png" },
    { name: "Home", type: "wish", emoji_img: "/seed_data/home.png" },
    { name: "Fitness", type: "wish", emoji_img: "/seed_data/fitness.png" },
  ];

  const locationCategories = [
    { name: "Travel", type: "location", emoji_img: "/seed_data/travel.png" },
    { name: "Small Trip", type: "location", emoji_img: "/seed_data/map.png" },
  ];

  for (const cat of [...wishCategories, ...locationCategories]) {
    await Category.updateOne(
      { name: cat.name, type: cat.type },
      { $setOnInsert: cat },
      { upsert: true }
    );
  }

  const wishCount = await Category.countDocuments({ type: "wish" });
  const locCount = await Category.countDocuments({ type: "location" });
  console.log(`Seeded ${wishCount} wish categories, ${locCount} location categories`);
  process.exit(0);
}

seed();
