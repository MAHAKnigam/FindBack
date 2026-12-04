const MAX_ITEM_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_ITEM_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export function validateItemImage(file: File | null): string | null {
  if (!file) return null;
  if (!ALLOWED_ITEM_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_ITEM_IMAGE_TYPES)[number])) {
    return "Please choose a JPEG, PNG or WebP image.";
  }
  if (file.size > MAX_ITEM_IMAGE_BYTES) {
    return "Please choose an image smaller than 5 MB.";
  }
  return null;
}
