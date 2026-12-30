const MANAGED_BUCKETS = new Set([
  'avatars',
  'poll-images',
  'poll-media',
  'post-media',
  'profile-media',
]);

/**
 * Extracts { bucket, path } from a Supabase public Storage URL if it points
 * to one of Decide Nepal's managed buckets. Returns null for external URLs.
 */
export function parseManagedStorageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;

  try {
    const parsed = new URL(rawUrl);
    const marker = '/storage/v1/object/public/';
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;

    const rest = parsed.pathname.slice(idx + marker.length);
    const slashIdx = rest.indexOf('/');
    if (slashIdx <= 0) return null;

    const bucket = rest.slice(0, slashIdx);
    if (!MANAGED_BUCKETS.has(bucket)) return null;

    const encodedPath = rest.slice(slashIdx + 1);
    if (!encodedPath) return null;

    const path = decodeURIComponent(encodedPath);
    return { bucket, path };
  } catch {
    return null;
  }
}

/**
 * Collects all managed Storage URLs referenced by a poll (cover + option images).
 */
export function collectPollMediaUrls(poll) {
  if (!poll) return [];
  const urls = [];
  if (poll.image_url) urls.push(poll.image_url);
  if (Array.isArray(poll.options)) {
    poll.options.forEach((opt) => {
      if (opt && typeof opt === 'object' && opt.image_url) {
        urls.push(opt.image_url);
      }
    });
  }
  return urls;
}

/**
 * Deletes one or more managed Storage URLs using the official Storage API
 * (`supabase.storage.from(bucket).remove(paths)`). Best-effort; never throws.
 */
export async function removeStorageUrls(supabase, urls = []) {
  if (!supabase || !Array.isArray(urls) || urls.length === 0) return;

  const pathsByBucket = new Map();
  urls.forEach((url) => {
    const parsed = parseManagedStorageUrl(url);
    if (!parsed) return;
    if (!pathsByBucket.has(parsed.bucket)) {
      pathsByBucket.set(parsed.bucket, new Set());
    }
    pathsByBucket.get(parsed.bucket).add(parsed.path);
  });

  await Promise.all(
    Array.from(pathsByBucket.entries()).map(async ([bucket, pathSet]) => {
      const paths = Array.from(pathSet);
      if (paths.length === 0) return;
      try {
        await supabase.storage.from(bucket).remove(paths);
      } catch (err) {
        console.warn(`Storage cleanup skipped for ${bucket}:`, err?.message || err);
      }
    })
  );
}
