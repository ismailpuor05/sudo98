// Parse supported video watch URLs into normalized provider metadata. Kept
// pure and dependency-free so the same rules validate YAML, normalize catalog
// data and can be unit-tested with Node's native runner.

// Explicit .ts extensions so Node's test runner can load this module directly.
import type { ProjectVideo, VideoProvider } from './types.ts';

export const videoProviderLabels: Record<VideoProvider, string> = {
  youtube: 'یوتیوب',
  aparat: 'آپارات',
};

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
]);
const APARAT_HOSTS = new Set(['aparat.com', 'www.aparat.com', 'm.aparat.com']);
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const APARAT_ID = /^[A-Za-z0-9]{5,10}$/;

function parseHttpsUrl(input: string): URL | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  return url;
}

function youtubeId(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    return segments.length === 1 && YOUTUBE_ID.test(segments[0]) ? segments[0] : null;
  }

  if (url.pathname === '/watch') {
    const ids = url.searchParams.getAll('v');
    return ids.length === 1 && YOUTUBE_ID.test(ids[0]) ? ids[0] : null;
  }

  if (segments.length === 2 && segments[0] === 'shorts' && YOUTUBE_ID.test(segments[1])) {
    return segments[1];
  }

  return null;
}

function aparatId(url: URL): string | null {
  const match = /^\/v\/([^/]+)\/?$/.exec(url.pathname);
  return match && APARAT_ID.test(match[1]) ? match[1] : null;
}

/**
 * Accept only canonical Aparat/YouTube watch URLs and generate trusted embed
 * URLs ourselves. Anything else returns null so it can be rejected by schema.
 */
export function parseVideoUrl(input: string): ProjectVideo | null {
  const url = parseHttpsUrl(input);
  if (!url) return null;

  const host = url.hostname.toLowerCase();

  if (YOUTUBE_HOSTS.has(host)) {
    const id = youtubeId(url);
    if (!id) return null;

    return {
      provider: 'youtube',
      id,
      watch_url: `https://www.youtube.com/watch?v=${id}`,
      // Privacy-enhanced domain; still only requested after a user click.
      embed_url: `https://www.youtube-nocookie.com/embed/${id}`,
    };
  }

  if (APARAT_HOSTS.has(host)) {
    const id = aparatId(url);
    if (!id) return null;

    // Verified against Aparat's own share/embed code:
    // https://www.aparat.com/video/video/embed/videohash/<id>/vt/frame
    return {
      provider: 'aparat',
      id,
      watch_url: `https://www.aparat.com/v/${id}`,
      embed_url: `https://www.aparat.com/video/video/embed/videohash/${id}/vt/frame`,
    };
  }

  return null;
}

/** Unique provider/id key used to reject duplicate videos in one project. */
export function videoKey(video: Pick<ProjectVideo, 'provider' | 'id'>): string {
  return `${video.provider}:${video.id}`;
}
