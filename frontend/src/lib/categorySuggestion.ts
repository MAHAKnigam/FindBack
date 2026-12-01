import type { Category } from "./types";

const keywordGroups: Record<string, string[]> = {
  "Electronics": ["phone", "mobile", "laptop", "tablet", "camera", "headphone", "earbuds", "charger", "watch", "usb", "computer"],
  "Bags & Luggage": ["bag", "backpack", "purse", "wallet", "suitcase", "luggage", "handbag"],
  "Documents & ID": ["document", "identity", " id ", "card", "passport", "license", "certificate", "pan", "aadhaar"],
  "Clothing": ["shirt", "t-shirt", "jacket", "coat", "dress", "trouser", "jeans", "shoe", "cap", "scarf"],
  "Jewellery & Accessories": ["ring", "chain", "necklace", "bracelet", "earring", "jewellery", "jewelry", "sunglasses"],
  "Keys": ["key", "keys", "keychain"],
  "Books & Stationery": ["book", "notebook", "pen", "pencil", "bag", "diary", "textbook"],
  "Vehicles": ["bicycle", "bike", "scooter", "motorcycle", "car", "vehicle", "helmet"],
  "Pets": ["dog", "cat", "puppy", "kitten", "pet", "bird"],
};

export type Category = { id: string; name: string };

export function suggestCategory(categories: Category[], title: string, description: string) {
  const text = ` ${title} ${description} `.toLowerCase();
  if (!title.trim() && !description.trim()) return null;
  let best: { category: Category; score: number } | null = null;
  for (const category of categories) {
    const keywords = keywordGroups[category.name] ?? [];
    const score = keywords.reduce((total, keyword) => total + (text.includes(keyword) ? 1 : 0), 0);
    if (score > 0 && (!best || score > best.score)) best = { category, score };
  }
  return best?.category ?? null;
}
