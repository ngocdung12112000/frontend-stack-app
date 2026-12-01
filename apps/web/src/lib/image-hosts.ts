/**
 * Hosts whose product images go through the next/image optimizer. Until the media service
 * (F14) exists, admins paste plain URLs, so anything else is rendered unoptimized instead of
 * failing. Extend with IMAGE_HOSTS=cdn.example.com,images.example.com (server env, build time).
 */
export const DEFAULT_IMAGE_HOSTS = [
  "picsum.photos",
  "images.unsplash.com",
  "placehold.co",
  "via.placeholder.com",
];

export function imageHosts(): string[] {
  const extra = (process.env.IMAGE_HOSTS ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);
  return [...DEFAULT_IMAGE_HOSTS, ...extra];
}

/** True when next/image may optimize this URL (host is allow-listed). */
export function isOptimizableImage(src: string): boolean {
  try {
    const url = new URL(src);
    return url.protocol === "https:" && imageHosts().includes(url.hostname);
  } catch {
    return false;
  }
}
