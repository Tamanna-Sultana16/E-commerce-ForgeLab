import "server-only";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import sharp from "sharp";

const LOCAL_IMAGE = /^\/uploads\/(profiles|products|vendors|portfolio)\/[a-f0-9-]+\.webp$/i;
const BLOB_IMAGE = /^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//i;
const BLOB_ASSET = /^https:\/\/[a-z0-9.-]+\.public\.blob\.vercel-storage\.com\/(profiles|products|vendors|portfolio)\/[a-f0-9-]+\.webp$/i;
const SEEDED_IMAGE = /^\/images\/[a-z0-9_.-]+$/i;

export function isSafeImageLocation(url: string) {
  return LOCAL_IMAGE.test(url) || BLOB_ASSET.test(url) || SEEDED_IMAGE.test(url);
}

export const MAX_IMAGE_SIZE = 4 * 1024 * 1024;

export async function saveImageUpload(file: File, kind: "profiles" | "products" | "vendors" | "portfolio") {
  const extension = path.extname(file.name).toLowerCase();
  const validType = (file.type === "image/jpeg" && [".jpg", ".jpeg"].includes(extension)) || (file.type === "image/png" && extension === ".png") || (file.type === "image/webp" && extension === ".webp");
  if (!validType || file.size < 1 || file.size > MAX_IMAGE_SIZE) throw new Error("Use a JPG, PNG, or WebP image up to 4 MB.");
  const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 25_000_000, failOn: "error" });
  const metadata = await image.metadata();
  if (!metadata.format || !["jpeg", "png", "webp"].includes(metadata.format) || !metadata.width || !metadata.height) {
    throw new Error("The selected file is not a valid supported image.");
  }
  const isProfile = kind === "profiles";
  const processed = await image.rotate().resize({ width: isProfile ? 800 : 1800, height: isProfile ? 800 : 1800, fit: isProfile ? "cover" : "inside", position: "attention", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  return storeWebpImage(kind, `${randomUUID()}.webp`, processed);
}

export async function storeWebpImage(kind: "profiles" | "products" | "vendors" | "portfolio", filename: string, content: Buffer) {
  const blobConfigured = process.env.VERCEL === "1" || Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  if (blobConfigured) {
    const blob = await put(`${kind}/${filename}`, content, { access: "public", addRandomSuffix: false });
    return blob.url;
  }
  const publicPath = `/uploads/${kind}/${filename}`;
  const directory = path.join(process.cwd(), "public", "uploads", kind);
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, filename), content, { flag: "wx" });
  return publicPath;
}

export async function deleteStoredImage(url: string | null | undefined) {
  if (url && BLOB_IMAGE.test(url)) {
    await del(url);
    return;
  }
  if (url && LOCAL_IMAGE.test(url)) {
    await unlink(path.join(process.cwd(), "public", url.slice(1))).catch(() => undefined);
  }
}
