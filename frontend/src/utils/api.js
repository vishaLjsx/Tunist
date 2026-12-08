import axios from 'axios';
import {
  ADMIN_SERVICE_URL,
  RECOMMENDATION_SERVICE_URL,
  SONG_SERVICE_URL,
  USER_SERVICE_URL,
} from '../config/api.config';

export const TOKEN_KEY = 'token';
export const UNAUTHORIZED_EVENT = 'tunist:unauthorized';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// Free-tier Render services sleep when idle and need up to ~60s to wake up.
const COLD_START_TIMEOUT = 75000;

const createClient = (baseURL, { auth = true } = {}) => {
  const client = axios.create({ baseURL, timeout: COLD_START_TIMEOUT });

  if (auth) {
    client.interceptors.request.use((config) => {
      const token = getToken();
      if (token) config.headers.token = token;
      return config;
    });

    client.interceptors.response.use(
      (response) => response,
      (error) => {
        // An expired/invalid session anywhere logs the user out (login itself is exempt).
        if (error.response?.status === 401 && !error.config?.skipAuthEvent && getToken()) {
          window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
        }
        return Promise.reject(error);
      }
    );
  }
  return client;
};

const userClient = createClient(USER_SERVICE_URL);
const songClient = createClient(SONG_SERVICE_URL, { auth: false });
const adminClient = createClient(ADMIN_SERVICE_URL);
const recommendationClient = createClient(RECOMMENDATION_SERVICE_URL, { auth: false });

export const userAPI = {
  login: (email, password) =>
    userClient.post('/user/login', { email, password }, { skipAuthEvent: true }),
  register: (name, email, password) =>
    userClient.post('/user/register', { name, email, password }, { skipAuthEvent: true }),
  me: () => userClient.get('/user/me'),
  updateProfile: (data) => userClient.patch('/user/me', data),
  toggleLike: (songId) => userClient.post(`/song/${songId}`),
};

export const songAPI = {
  getAlbums: () => songClient.get('/album/all'),
  getSongs: () => songClient.get('/song/all'),
  getAlbum: (id) => songClient.get(`/album/${id}`),
  getSong: (id) => songClient.get(`/song/${id}`),
};

export const adminAPI = {
  getAlbums: () => adminClient.get('/albums'),
  getSongs: () => adminClient.get('/songs'),

  createAlbum: ({ title, description, thumbnail }, onProgress) => {
    const form = new FormData();
    form.append('title', title);
    form.append('description', description || '');
    form.append('file', thumbnail);
    return adminClient.post('/album/new', form, { onUploadProgress: onProgress, timeout: 0 });
  },

  createSong: ({ title, description, audio, albumId }, onProgress) => {
    const form = new FormData();
    form.append('title', title);
    form.append('description', description || '');
    form.append('album', albumId);
    form.append('file', audio);
    return adminClient.post('/song/new', form, { onUploadProgress: onProgress, timeout: 0 });
  },

  addSongThumbnail: (songId, thumbnail) => {
    const form = new FormData();
    form.append('file', thumbnail);
    return adminClient.post(`/song/${songId}`, form, { timeout: 0 });
  },

  deleteAlbum: (albumId) => adminClient.delete(`/album/${albumId}`),
  deleteSong: (songId) => adminClient.delete(`/song/${songId}`),
};

export const recommendationAPI = {
  health: () => recommendationClient.get('/health'),
  options: () => recommendationClient.get('/api/options'),
  modelInfo: () => recommendationClient.get('/api/model-info'),
  recommend: (emotion, numRecommendations, filters) =>
    recommendationClient.post('/api/recommend', {
      emotion,
      num_recommendations: numRecommendations,
      filters,
    }),
  similar: (artist, song, numRecommendations = 6) =>
    recommendationClient.post('/api/similar', {
      artist,
      song,
      num_recommendations: numRecommendations,
    }),
};

/** Turns any axios/network error into a message that is safe to show users. */
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.response?.data?.error) return error.response.data.error;
  if (error?.code === 'ECONNABORTED') {
    return 'The server took too long to respond. It may be waking up, please try again.';
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Could not reach the server. Check your connection and try again.';
  }
  return fallback;
};
