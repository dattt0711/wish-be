// Flatten a populated Mongoose doc to match the old SQLite API shape
export function formatDoc(doc: any) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  obj.id = obj._id;
  delete obj._id;
  delete obj.__v;

  // Flatten populated category
  if (obj.category_id && typeof obj.category_id === "object") {
    obj.category_name = obj.category_id.name;
    obj.category_emoji = obj.category_id.emoji_img;
    obj.category_id = obj.category_id._id;
  }

  return obj;
}

export function formatDocs(docs: any[]) {
  return docs.map(formatDoc);
}
