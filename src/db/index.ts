import Database from "better-sqlite3";
import path from "path";

const db = new Database(path.join(process.cwd(), "wishes.db"));

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('wish', 'location')),
    emoji_img TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(name, type)
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS wishes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    category_id INTEGER NOT NULL,
    owner TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (category_id) REFERENCES categories(id)
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS locations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category_id INTEGER NOT NULL,
    address TEXT,
    proposed_by TEXT NOT NULL,
    note TEXT,
    location_img TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (category_id) REFERENCES categories(id)
  )
`);

// Auto-seed wish categories if empty
const count = (db.prepare("SELECT COUNT(*) as c FROM categories WHERE type = 'wish'").get() as any).c;
if (count === 0) {
  const seedCategories = [
    { name: "Restaurants", emoji_img: "/seed_data/restaurant.png" },
    { name: "Travel", emoji_img: "/seed_data/travel.png" },
    { name: "Movies", emoji_img: "/seed_data/movie.png" },
    { name: "Shopping", emoji_img: "/seed_data/shopping.png" },
    { name: "Activities", emoji_img: "/seed_data/activities.png" },
    { name: "Books", emoji_img: "/seed_data/books.png" },
    { name: "Home", emoji_img: "/seed_data/home.png" },
    { name: "Fitness", emoji_img: "/seed_data/fitness.png" },
  ];
  const insert = db.prepare("INSERT INTO categories (name, type, emoji_img) VALUES (?, ?, ?)");
  const seedAll = db.transaction(() => {
    for (const cat of seedCategories) insert.run(cat.name, "wish", cat.emoji_img);
  });
  seedAll();
  console.log("Seeded wish categories");
}

// Auto-seed location categories if empty
const locationCount = (db.prepare("SELECT COUNT(*) as c FROM categories WHERE type = 'location'").get() as any).c;
if (locationCount === 0) {
  const seedLocationCategories = [
    { name: "Travel", emoji_img: "/seed_data/travel.png" },
    { name: "Small Trip", emoji_img: "/seed_data/map.png" },
  ];
  const insertLoc = db.prepare("INSERT INTO categories (name, type, emoji_img) VALUES (?, ?, ?)");
  const seedLoc = db.transaction(() => {
    for (const cat of seedLocationCategories) insertLoc.run(cat.name, "location", cat.emoji_img);
  });
  seedLoc();
  console.log("Seeded location categories");
}

export default db;
