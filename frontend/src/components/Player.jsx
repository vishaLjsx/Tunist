import { Link } from 'react-router-dom';
import { HiQueueList, HiSpeakerWave, HiSpeakerXMark } from 'react-icons/hi2';
import {
  TbArrowsShuffle,
  TbPlayerPauseFilled,
  TbPlayerPlayFilled,
  TbPlayerSkipBackFilled,
  TbPlayerSkipForwardFilled,
  TbRepeat,
  TbRepeatOnce,
} from 'react-icons/tb';
import { usePlayer } from '../contexts/PlayerContext';
import { coverOf, formatTime } from '../utils/helpers';
import LikeButton from './LikeButton';
import { Spinner } from './States';

const Slider = ({ value, max, onChange, label, className = '' }) => {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <input
      type="range"
      className={`slider ${className}`}
      min={0}
      max={max || 0}
      step="any"
      value={Math.min(value, max || 0)}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label={label}
      style={{ '--fill': `${pct}%` }}
    />
  );
};

const ToggleIcon = ({ active, onClick, label, children }) => (
  <button
    onClick={onClick}
    aria-label={label}
    aria-pressed={active}
    title={label}
    className={`relative p-1 transition ${active ? 'text-violet-400' : 'text-neutral-400 hover:text-white'}`}
  >
    {children}
    {active && <span className="absolute -bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-violet-400" />}
  </button>
);

/** Bottom "now playing" bar. Hidden until something is queued. */
const Player = () => {
  const {
    currentSong,
    queue,
    isPlaying,
    isBuffering,
    currentTime,
    duration,
    volume,
    muted,
    shuffle,
    repeat,
    error,
    togglePlay,
    next,
    previous,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
  } = usePlayer();

  if (!currentSong) return null;

  const PlayIcon = isPlaying ? TbPlayerPauseFilled : TbPlayerPlayFilled;

  return (
    <footer className="relative z-30 grid shrink-0 grid-cols-[1fr_auto] items-center gap-3 border-t border-neutral-800 bg-black px-3 py-2 sm:grid-cols-[1fr_2fr_1fr] sm:px-4 sm:py-3">
      {/* Mobile progress line */}
      <div className="absolute inset-x-0 top-0 h-0.5 bg-neutral-800 sm:hidden">
        <div
          className="h-full bg-violet-400"
          style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
        />
      </div>

      {/* Now playing */}
      <div className="flex min-w-0 items-center gap-3">
        <img
          src={coverOf(currentSong, 56)}
          alt=""
          className="h-12 w-12 shrink-0 rounded object-cover sm:h-14 sm:w-14"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{currentSong.title}</p>
          {currentSong.album_id ? (
            <Link
              to={`/album/${currentSong.album_id}`}
              className="block truncate text-xs text-neutral-400 hover:text-white hover:underline"
            >
              {currentSong.album_title || currentSong.description}
            </Link>
          ) : (
            <p className="truncate text-xs text-neutral-400">{currentSong.description}</p>
          )}
          {error && <p className="truncate text-xs text-red-400">{error}</p>}
        </div>
        <LikeButton songId={currentSong.id} alwaysVisible className="h-5 w-5" />
      </div>

      {/* Controls */}
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-3 sm:gap-5">
          <span className="hidden sm:inline-flex">
            <ToggleIcon active={shuffle} onClick={toggleShuffle} label="Shuffle">
              <TbArrowsShuffle className="h-5 w-5" />
            </ToggleIcon>
          </span>
          <button
            onClick={previous}
            className="hidden p-1 text-neutral-300 hover:text-white sm:inline-flex"
            aria-label="Previous"
          >
            <TbPlayerSkipBackFilled className="h-5 w-5" />
          </button>
          <button
            onClick={togglePlay}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black transition hover:scale-105"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isBuffering && isPlaying ? (
              <Spinner className="h-4 w-4 border-neutral-300 border-t-black" />
            ) : (
              <PlayIcon className="h-5 w-5" />
            )}
          </button>
          <button
            onClick={next}
            className="p-1 text-neutral-300 hover:text-white"
            aria-label="Next"
            disabled={queue.length === 0}
          >
            <TbPlayerSkipForwardFilled className="h-5 w-5" />
          </button>
          <span className="hidden sm:inline-flex">
            <ToggleIcon
              active={repeat !== 'off'}
              onClick={cycleRepeat}
              label={`Repeat: ${repeat}`}
            >
              {repeat === 'one' ? <TbRepeatOnce className="h-5 w-5" /> : <TbRepeat className="h-5 w-5" />}
            </ToggleIcon>
          </span>
        </div>
        <div className="hidden w-full max-w-xl items-center gap-2 text-[11px] tabular-nums text-neutral-400 sm:flex">
          <span className="w-10 text-right">{formatTime(currentTime)}</span>
          <Slider value={currentTime} max={duration} onChange={seek} label="Seek" />
          <span className="w-10">{formatTime(duration)}</span>
        </div>
      </div>

      {/* Volume */}
      <div className="hidden items-center justify-end gap-2 sm:flex">
        <span className="hidden items-center gap-1 text-xs text-neutral-500 md:flex" title="Songs in queue">
          <HiQueueList className="h-4 w-4" /> {queue.length}
        </span>
        <button
          onClick={toggleMute}
          className="p-1 text-neutral-300 hover:text-white"
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted || volume === 0 ? (
            <HiSpeakerXMark className="h-5 w-5" />
          ) : (
            <HiSpeakerWave className="h-5 w-5" />
          )}
        </button>
        <Slider
          value={muted ? 0 : volume}
          max={1}
          onChange={setVolume}
          label="Volume"
          className="max-w-28"
        />
      </div>
    </footer>
  );
};

export default Player;
