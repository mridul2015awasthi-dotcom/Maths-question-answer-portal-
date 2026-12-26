import { put, del } from "@vercel/blob";
import crypto from "crypto";
import { MAX_IMAGE_BYTES } from "./constants";

const ALLOWED_TYPES = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/heic", "heic"],
  ["image/heif", "heif"],
]);

export async function uploadImageToBlob(
  file: File,
  folder: "questions" | "answers"
): Promise<string> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("कृपया केवल JPG, PNG या WebP फोटो ही अपलोड करें।");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("फोटो का साइज़ 4 MB से कम होना चाहिए।");
  }
  const ext = ALLOWED_TYPES.get(file.type) || "jpg";
  const pathname = `${folder}/${crypto.randomUUID()}.${ext}`;
  const blob = await put(pathname, file, {
    access: "public",
    addRandomSuffix: false,
    contentType: file.type,
  });
  return blob.url;
}

export async function deleteBlobSafely(url: string | null | undefined) {
  if (!url) return;
  if (!url.includes(".blob.vercel-storage.com")) return;
  try {
    await del(url);
  } catch {
    // Ignore cleanup errors so DB deletion still succeeds
  }
}
