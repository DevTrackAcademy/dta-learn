import "server-only";
import { DeleteObjectsCommand, GetObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client, NoSuchKey } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { serverEnv } from "@/lib/env";

/**
 * S3 storage (design §18):
 *   public/…   course images and thumbnails — public-read via bucket policy
 *   private/…  attachments and downloads — signed GET URLs (10 min) after an access check
 *   interactives/<id>/<upload>/…  uploaded animation bundles — not public; served by /embed/interactives
 * Uploads go straight from the browser to S3 with a presigned PUT.
 */

let client: S3Client | null = null;

function s3(): S3Client {
  if (!client) {
    const cfg = serverEnv.s3();
    client = new S3Client({
      region: cfg.region,
      // Without explicit keys the default chain is used (e.g. Amplify's SSR compute role).
      credentials: cfg.accessKeyId && cfg.secretAccessKey ? { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey } : undefined,
      // The SDK's default flexible checksums would bake the CRC32 of an empty
      // body into presigned PUT URLs, so S3 rejects the browser's real upload.
      requestChecksumCalculation: "WHEN_REQUIRED",
    });
  }
  return client;
}

export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;

const ALLOWED_TYPES = [
  /^image\/(png|jpe?g|gif|webp|svg\+xml|avif)$/,
  /^video\/(mp4|webm)$/,
  /^application\/(pdf|zip|x-zip-compressed|gzip|x-gzip|x-tar|json)$/,
  /^text\/(plain|markdown|csv)$/,
];

export function isAllowedContentType(type: string): boolean {
  return ALLOWED_TYPES.some((re) => re.test(type));
}

function safeFileName(name: string): string {
  const cleaned = name.normalize("NFKD").replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  return cleaned.slice(-120) || "file";
}

export function buildKey(visibility: "public" | "private", fileName: string): string {
  const d = new Date();
  const month = `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  return `${visibility}/${month}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(fileName)}`;
}

export function publicUrl(key: string): string {
  const cfg = serverEnv.s3();
  const base = cfg.publicBaseUrl?.replace(/\/+$/, "") ?? `https://${cfg.bucket}.s3.${cfg.region}.amazonaws.com`;
  return `${base}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export async function presignUpload(key: string, contentType: string, size: number): Promise<string> {
  const cfg = serverEnv.s3();
  // Signed headers must be sent unchanged by the browser: Content-Type is, and
  // Content-Length is set automatically from the file, which enforces the size.
  const command = new PutObjectCommand({
    Bucket: cfg.bucket,
    Key: key,
    ContentType: contentType,
    ContentLength: size,
  });
  return getSignedUrl(s3(), command, { expiresIn: 600 });
}

export async function presignDownload(key: string, downloadName?: string): Promise<string> {
  const cfg = serverEnv.s3();
  const command = new GetObjectCommand({
    Bucket: cfg.bucket,
    Key: key,
    ResponseContentDisposition: `attachment; filename="${safeFileName(downloadName ?? key.split("/").pop() ?? "file")}"`,
  });
  return getSignedUrl(s3(), command, { expiresIn: 600 });
}

/** Read an object (server-side). Returns null when the key doesn't exist. */
export async function getObject(key: string): Promise<{ body: ReadableStream; contentType?: string; contentLength?: number; etag?: string } | null> {
  const cfg = serverEnv.s3();
  try {
    const res = await s3().send(new GetObjectCommand({ Bucket: cfg.bucket, Key: key }));
    if (!res.Body) return null;
    return { body: res.Body.transformToWebStream(), contentType: res.ContentType, contentLength: res.ContentLength, etag: res.ETag };
  } catch (e) {
    if (e instanceof NoSuchKey || (e as { name?: string }).name === "NoSuchKey") return null;
    throw e;
  }
}

/** Delete every object under a prefix (e.g. an interactive's uploads). */
export async function deletePrefix(prefix: string): Promise<number> {
  if (!prefix.endsWith("/") || prefix.split("/").filter(Boolean).length < 2) throw new Error(`Refusing to delete a broad prefix: ${prefix}`);
  const cfg = serverEnv.s3();
  let deleted = 0;
  let token: string | undefined;
  do {
    const page = await s3().send(new ListObjectsV2Command({ Bucket: cfg.bucket, Prefix: prefix, ContinuationToken: token }));
    const keys = (page.Contents ?? []).map((o) => ({ Key: o.Key! }));
    if (keys.length) {
      await s3().send(new DeleteObjectsCommand({ Bucket: cfg.bucket, Delete: { Objects: keys, Quiet: true } }));
      deleted += keys.length;
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);
  return deleted;
}
