// Service URLs. Each can be overridden with a VITE_* variable (see .env.example);
// otherwise the deployed Render services are used, so a plain `npm run build`
// produces a working production bundle with no extra configuration.
const DEFAULTS = {
  user: 'https://tunist-user-service.onrender.com/api/v1',
  song: 'https://tunist-song-service.onrender.com/api/v1',
  admin: 'https://tunist-admin-service-1.onrender.com/api/v1',
  recommendation: 'https://song-recommendation-using.onrender.com',
};

const env = import.meta.env;
const clean = (url) => url.replace(/\/+$/, '');

export const USER_SERVICE_URL = clean(env.VITE_USER_SERVICE_URL || DEFAULTS.user);
export const SONG_SERVICE_URL = clean(env.VITE_SONG_SERVICE_URL || DEFAULTS.song);
export const ADMIN_SERVICE_URL = clean(env.VITE_ADMIN_SERVICE_URL || DEFAULTS.admin);
export const RECOMMENDATION_SERVICE_URL = clean(
  env.VITE_RECOMMENDATION_SERVICE_URL || DEFAULTS.recommendation
);
