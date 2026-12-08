import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  UNAUTHORIZED_EVENT,
  clearToken,
  getErrorMessage,
  getToken,
  setToken,
  userAPI,
} from '../utils/api';

const AuthContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

/**
 * status:
 *  - "loading"          checking a saved token with the server
 *  - "authenticated"    user is loaded
 *  - "unauthenticated"  no token / token rejected
 *  - "error"            token exists but the server could not be reached (e.g. cold start)
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (getToken() ? 'loading' : 'unauthenticated'));
  const [error, setError] = useState('');

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  const loadUser = useCallback(async () => {
    if (!getToken()) {
      setStatus('unauthenticated');
      return;
    }
    setStatus('loading');
    setError('');
    try {
      const { data } = await userAPI.me();
      setUser(data.user || data);
      setStatus('authenticated');
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
      } else {
        // Keep the token: the server is probably just waking up.
        setError(getErrorMessage(err));
        setStatus('error');
      }
    }
  }, [logout]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout);
  }, [logout]);

  const startSession = useCallback((data) => {
    setToken(data.token);
    setUser(data.user);
    setStatus('authenticated');
    setError('');
    return data.user;
  }, []);

  const login = useCallback(
    async (email, password) => {
      try {
        const { data } = await userAPI.login(email.trim(), password);
        return startSession(data);
      } catch (err) {
        throw new Error(getErrorMessage(err, 'Login failed'), { cause: err });
      }
    },
    [startSession]
  );

  const register = useCallback(
    async (name, email, password) => {
      try {
        const { data } = await userAPI.register(name.trim(), email.trim(), password);
        return startSession(data);
      } catch (err) {
        throw new Error(getErrorMessage(err, 'Registration failed'), { cause: err });
      }
    },
    [startSession]
  );

  const updateProfile = useCallback(async (changes) => {
    try {
      const { data } = await userAPI.updateProfile(changes);
      setUser(data.user);
      return data.user;
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Could not update profile'), { cause: err });
    }
  }, []);

  const likedIds = useMemo(() => new Set((user?.playlist || []).map(String)), [user]);

  const isLiked = useCallback((songId) => likedIds.has(String(songId)), [likedIds]);

  /** Optimistically likes/unlikes a song, rolling back if the request fails. */
  const toggleLike = useCallback(
    async (songId) => {
      if (!user) return false;
      const id = String(songId);
      const previous = user;
      const playlist = (previous.playlist || []).map(String);
      setUser({
        ...previous,
        playlist: playlist.includes(id) ? playlist.filter((p) => p !== id) : [...playlist, id],
      });
      try {
        const { data } = await userAPI.toggleLike(id);
        if (data.user) setUser(data.user);
        return data.liked;
      } catch (err) {
        setUser(previous);
        throw new Error(getErrorMessage(err, 'Could not update Liked Songs'), { cause: err });
      }
    },
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      status,
      error,
      isAuthenticated: status === 'authenticated',
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      retry: loadUser,
      updateProfile,
      isLiked,
      toggleLike,
      likedIds,
    }),
    [user, status, error, login, register, logout, loadUser, updateProfile, isLiked, toggleLike, likedIds]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
