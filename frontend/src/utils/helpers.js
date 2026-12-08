import logo from '../assets/tunist-logo.png';

export const FALLBACK_COVER = logo;

/**
 * Asks Cloudinary for a resized, auto-format (WebP/AVIF) square instead of the
 * original upload, which can be several MB. Non-Cloudinary URLs pass through.
 */
export const thumb = (url, size = 300) => {
  if (typeof url !== 'string' || !url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url || FALLBACK_COVER;
  }
  const px = Math.round(size * 2); // 2x for high-DPI screens
  return url.replace('/image/upload/', `/image/upload/c_fill,w_${px},h_${px},q_auto,f_auto/`);
};

/** Song cover: its own thumbnail, else its album's cover, else the app logo. */
export const coverOf = (song, size = 300) =>
  thumb(song?.thumbnail || song?.album_thumbnail || FALLBACK_COVER, size);

export const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

export const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || '?';

export const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};
