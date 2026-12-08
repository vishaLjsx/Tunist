import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { coverOf } from '../utils/helpers';
import { useAuth } from './AuthContext';

const PlayerContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const usePlayer = () => {
  const context = useContext(PlayerContext);
  if (!context) throw new Error('usePlayer must be used within a PlayerProvider');
  return context;
};

const VOLUME_KEY = 'tunist:volume';
const REPEAT_MODES = ['off', 'all', 'one'];

const readVolume = () => {
  const raw = localStorage.getItem(VOLUME_KEY);
  const saved = raw === null ? NaN : Number(raw);
  return saved >= 0 && saved <= 1 ? saved : 0.8;
};

/**
 * One <audio> element for the whole app, so only one song plays at a time and
 * playback continues while the user navigates between pages.
 */
export const PlayerProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const audioRef = useRef(null);

  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(readVolume);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('off');
  const [error, setError] = useState('');

  const currentSong = index >= 0 ? queue[index] ?? null : null;

  // Load a new source whenever the current song changes.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!currentSong) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      return;
    }
    setError('');
    setCurrentTime(0);
    setDuration(0);
    audio.src = currentSong.audio;
    audio.play().catch((err) => {
      if (err.name !== 'AbortError') setIsPlaying(false);
    });
  }, [currentSong]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      audioRef.current.muted = muted;
    }
    localStorage.setItem(VOLUME_KEY, String(volume));
  }, [volume, muted]);

  // Stop and clear everything when the user signs out.
  useEffect(() => {
    if (!isAuthenticated) {
      setQueue([]);
      setIndex(-1);
      setIsPlaying(false);
    }
  }, [isAuthenticated]);

  const playQueue = useCallback((songs, startIndex = 0) => {
    const playable = songs.filter((s) => s?.audio);
    if (playable.length === 0) return;
    const start = Math.min(Math.max(startIndex, 0), playable.length - 1);
    setQueue(playable);
    setIndex(start);
  }, []);

  /** Plays `song`; `context` (e.g. the album or list it was clicked in) becomes the queue. */
  const playSong = useCallback(
    (song, context = [song]) => {
      const list = context.some((s) => s.id === song.id) ? context : [song];
      if (currentSong?.id === song.id && list.length === queue.length) {
        const audio = audioRef.current;
        if (audio.paused) audio.play().catch(() => setIsPlaying(false));
        else audio.pause();
        return;
      }
      const playable = list.filter((s) => s?.audio);
      playQueue(
        playable,
        playable.findIndex((s) => s.id === song.id)
      );
    },
    [currentSong, queue.length, playQueue]
  );

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;
    if (audio.paused) audio.play().catch(() => setIsPlaying(false));
    else audio.pause();
  }, [currentSong]);

  const next = useCallback(
    (auto = false) => {
      if (queue.length === 0) return;
      if (shuffle && queue.length > 1) {
        let n = index;
        while (n === index) n = Math.floor(Math.random() * queue.length);
        setIndex(n);
        return;
      }
      if (index < queue.length - 1) {
        setIndex(index + 1);
      } else if (repeat === 'all' || !auto) {
        if (queue.length === 1) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(() => {});
        } else {
          setIndex(0);
        }
      } else {
        setIsPlaying(false);
      }
    },
    [queue.length, index, shuffle, repeat]
  );

  const previous = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || queue.length === 0) return;
    // Like most players: restart the song unless we're in its first 3 seconds.
    if (audio.currentTime > 3 || index === 0) {
      audio.currentTime = 0;
      return;
    }
    setIndex(index - 1);
  }, [queue.length, index]);

  const seek = useCallback((time) => {
    const audio = audioRef.current;
    if (audio && Number.isFinite(time)) {
      audio.currentTime = time;
      setCurrentTime(time);
    }
  }, []);

  const setVolume = useCallback((v) => {
    setVolumeState(Math.min(Math.max(v, 0), 1));
    setMuted(false);
  }, []);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);
  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);
  const cycleRepeat = useCallback(
    () => setRepeat((r) => REPEAT_MODES[(REPEAT_MODES.indexOf(r) + 1) % REPEAT_MODES.length]),
    []
  );

  const handleEnded = () => {
    if (repeat === 'one') {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    } else {
      next(true);
    }
  };

  // OS / headset / lock-screen controls.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    if (!currentSong) {
      navigator.mediaSession.metadata = null;
      return;
    }
    navigator.mediaSession.metadata = new window.MediaMetadata({
      title: currentSong.title,
      artist: currentSong.description || 'Tunist',
      album: currentSong.album_title || '',
      artwork: [{ src: coverOf(currentSong, 256), sizes: '512x512' }],
    });
    // Explicit play/pause (not toggle): the OS may send "play" while already playing.
    const handlers = {
      play: () => audioRef.current?.play().catch(() => setIsPlaying(false)),
      pause: () => audioRef.current?.pause(),
      previoustrack: previous,
      nexttrack: () => next(),
    };
    Object.entries(handlers).forEach(([action, handler]) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        /* unsupported action */
      }
    });
  }, [currentSong, previous, next]);

  // Space bar toggles playback (unless typing in a field).
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (e.code !== 'Space' || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(tag)) return;
      if (e.target?.isContentEditable || !currentSong) return;
      e.preventDefault();
      togglePlay();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePlay, currentSong]);

  const value = useMemo(
    () => ({
      queue,
      currentSong,
      isPlaying,
      isBuffering,
      currentTime,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      error,
      playSong,
      playQueue,
      togglePlay,
      next: () => next(false),
      previous,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
    }),
    [
      queue,
      currentSong,
      isPlaying,
      isBuffering,
      currentTime,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      error,
      playSong,
      playQueue,
      togglePlay,
      next,
      previous,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
    ]
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => setIsBuffering(false)}
        onCanPlay={() => setIsBuffering(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onEnded={handleEnded}
        onError={() => {
          if (currentSong) {
            setError('This track could not be played.');
            setIsPlaying(false);
            setIsBuffering(false);
          }
        }}
      />
    </PlayerContext.Provider>
  );
};
