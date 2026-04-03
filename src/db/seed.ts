import db from "./index";

const wishCategories = [
  { name: "Restaurants", emoji_img: "/seed_data/restaurant.png" },
  { name: "Travel", emoji_img: "/seed_data/travel.png" },
  { name: "Movies", emoji_img: "/seed_data/movie.png" },
  { name: "Shopping", emoji_img: "/seed_data/shopping.png" },
  { name: "Activities", emoji_img: "/seed_data/activities.png" },
  { name: "Books", emoji_img: "/seed_data/books.png" },
  { name: "Home", emoji_img: "/seed_data/home.png" },
  { name: "Fitness", emoji_img: "/seed_data/fitness.png" },
];

const insert = db.prepare(
  "INSERT OR IGNORE INTO categories (name, type, emoji_img) VALUES (?, ?, ?)"
);

const seedAll = db.transaction(() => {
  for (const cat of wishCategories) {
    insert.run(cat.name, "wish", cat.emoji_img);
  }
});

seedAll();

const locationCategories = [
  { name: "Travel", emoji_img: "/seed_data/travel.png" },
  { name: "Small Trip", emoji_img: "/seed_data/map.png" },
];

const seedLocations = db.transaction(() => {
  for (const cat of locationCategories) {
    insert.run(cat.name, "location", cat.emoji_img);
  }
});

seedLocations();

const wishCount = (db.prepare("SELECT COUNT(*) as c FROM categories WHERE type = 'wish'").get() as any).c;
const locCount = (db.prepare("SELECT COUNT(*) as c FROM categories WHERE type = 'location'").get() as any).c;
console.log(`Seeded ${wishCount} wish categories, ${locCount} location categories`);
