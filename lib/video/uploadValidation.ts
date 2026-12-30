const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-msvideo",
]);

export function validateVideoUpload(contentType: string, size: number, maxBytes: number): string | null {
  if (!ALLOWED_VIDEO_TYPES.has(contentType)) return "Invalid video type";
  if (!Number.isFinite(size) || size <= 0 || size > maxBytes) return "Invalid video size";
  return null;
}
