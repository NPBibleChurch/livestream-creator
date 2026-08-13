const EXTENSION_MIME_TYPES = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

const ALLOWED_MIME_TYPES = new Set(Object.values(EXTENSION_MIME_TYPES));

/**
 * Downloads an image from a URL and returns its bytes plus a supported mime type —
 * preferring the response's Content-Type header, falling back to the URL's file
 * extension when that header is missing or generic (e.g. application/octet-stream).
 */
export async function fetchImage(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download image (${response.status}) from ${url}`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  const contentType = response.headers.get("content-type")?.split(";")[0].trim();
  const extension = new URL(url).pathname.match(/\.[^./]+$/)?.[0].toLowerCase();

  const mimeType = ALLOWED_MIME_TYPES.has(contentType) ? contentType : EXTENSION_MIME_TYPES[extension];
  if (!mimeType) {
    throw new Error(`Unsupported or undetectable image type for ${url} (use a .png or .jpg/.jpeg image)`);
  }

  const filename = new URL(url).pathname.split("/").pop() || "image";

  return { buffer, mimeType, filename };
}
