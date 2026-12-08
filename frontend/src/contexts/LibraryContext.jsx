import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getErrorMessage, songAPI } from '../utils/api';
import { useAuth } from './AuthContext';

const LibraryContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useLibrary = () => {
  const context = useContext(LibraryContext);
  if (!context) throw new Error('useLibrary must be used within a LibraryProvider');
  return context;
};

/**
 * Loads the full catalogue (albums + songs) once per session and shares it
 * with every page, so navigating around never re-fetches or flashes spinners.
 */
export const LibraryProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [albums, setAlbums] = useState([]);
  const [songs, setSongs] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | loading | ready | error
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setStatus((s) => (s === 'ready' ? s : 'loading'));
    setError('');
    try {
      const [albumRes, songRes] = await Promise.all([songAPI.getAlbums(), songAPI.getSongs()]);
      const albumList = Array.isArray(albumRes.data) ? albumRes.data : [];
      const songList = Array.isArray(songRes.data) ? songRes.data : [];
      const byId = new Map(albumList.map((a) => [a.id, a]));

      // Fill in album info client-side so the UI works with any song_service version.
      const enriched = songList.map((song) => {
        const album = byId.get(song.album_id);
        return {
          ...song,
          album_title: song.album_title ?? album?.title ?? null,
          album_thumbnail: song.album_thumbnail ?? album?.thumbnail ?? null,
        };
      });
      const counts = enriched.reduce((acc, s) => {
        acc.set(s.album_id, (acc.get(s.album_id) || 0) + 1);
        return acc;
      }, new Map());

      setAlbums(albumList.map((a) => ({ ...a, song_count: a.song_count ?? counts.get(a.id) ?? 0 })));
      setSongs(enriched);
      setStatus('ready');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load the music library'));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) refresh();
  }, [isAuthenticated, refresh]);

  const value = useMemo(
    () => ({
      albums,
      songs,
      status,
      error,
      loading: status === 'idle' || status === 'loading',
      refresh,
      getAlbum: (id) => albums.find((a) => String(a.id) === String(id)),
      // Track order = upload order.
      getAlbumSongs: (id) =>
        songs.filter((s) => String(s.album_id) === String(id)).sort((a, b) => a.id - b.id),
    }),
    [albums, songs, status, error, refresh]
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
};
