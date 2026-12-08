import { Link, useNavigate } from 'react-router-dom';
import { HiClock } from 'react-icons/hi2';
import { TbPlayerPauseFilled, TbPlayerPlayFilled } from 'react-icons/tb';
import { usePlayer } from '../contexts/PlayerContext';
import { coverOf, thumb } from '../utils/helpers';
import LikeButton from './LikeButton';

/** Animated bars shown next to the track that is currently playing. */
export const Equalizer = () => (
  <span className="flex h-3.5 items-end gap-[2px]" aria-label="Now playing">
    {[0, 0.2, 0.4].map((delay) => (
      <span
        key={delay}
        className="eq-bar w-[3px] rounded-sm bg-violet-400"
        style={{ height: '100%', animationDelay: `${delay}s` }}
      />
    ))}
  </span>
);

/** Round play/pause button that plays `songs` as a queue (or toggles if already playing it). */
export const PlayButton = ({ songs, size = 'h-12 w-12', iconSize = 'h-5 w-5', className = '' }) => {
  const { currentSong, isPlaying, playQueue, togglePlay } = usePlayer();
  const playingThis = currentSong && songs.some((s) => s.id === currentSong.id);
  const disabled = songs.length === 0;

  const onClick = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (playingThis) togglePlay();
    else playQueue(songs, 0);
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={playingThis && isPlaying ? 'Pause' : 'Play'}
      className={`flex shrink-0 items-center justify-center rounded-full bg-violet-500 text-black shadow-lg transition hover:scale-105 hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-40 ${size} ${className}`}
    >
      {playingThis && isPlaying ? (
        <TbPlayerPauseFilled className={iconSize} />
      ) : (
        <TbPlayerPlayFilled className={iconSize} />
      )}
    </button>
  );
};

export const AlbumCard = ({ album }) => {
  const navigate = useNavigate();
  return (
    <div
      onClick={() => navigate(`/album/${album.id}`)}
      className="group cursor-pointer rounded-lg bg-neutral-900/60 p-3 transition-colors hover:bg-neutral-800"
    >
      <div className="relative mb-3">
        <img
          src={thumb(album.thumbnail, 240)}
          alt={album.title}
          loading="lazy"
          className="aspect-square w-full rounded-md object-cover shadow-lg"
        />
      </div>
      <Link
        to={`/album/${album.id}`}
        onClick={(e) => e.stopPropagation()}
        className="block truncate font-semibold text-white"
      >
        {album.title}
      </Link>
      <p className="mt-1 line-clamp-2 text-sm text-neutral-400">
        {album.description || `${album.song_count ?? 0} songs`}
      </p>
    </div>
  );
};

export const SongCard = ({ song, queue }) => {
  const { currentSong, isPlaying, playSong } = usePlayer();
  const active = currentSong?.id === song.id;
  return (
    <div
      onClick={() => playSong(song, queue)}
      className="group relative cursor-pointer rounded-lg bg-neutral-900/60 p-3 transition-colors hover:bg-neutral-800"
    >
      <div className="relative mb-3">
        <img
          src={coverOf(song, 240)}
          alt={song.title}
          loading="lazy"
          className="aspect-square w-full rounded-md object-cover shadow-lg"
        />
        <span
          className={`absolute bottom-2 right-2 flex h-11 w-11 items-center justify-center rounded-full bg-violet-500 text-black shadow-xl transition-all ${
            active ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100'
          }`}
        >
          {active && isPlaying ? (
            <TbPlayerPauseFilled className="h-5 w-5" />
          ) : (
            <TbPlayerPlayFilled className="h-5 w-5" />
          )}
        </span>
      </div>
      <p className={`truncate font-semibold ${active ? 'text-violet-400' : 'text-white'}`}>
        {song.title}
      </p>
      <p className="mt-1 truncate text-sm text-neutral-400">
        {song.album_title || song.description || 'Single'}
      </p>
    </div>
  );
};

/** Spotify-style numbered track list. `showAlbum` adds an album column. */
export const TrackList = ({ songs, showAlbum = true, showCover = true }) => {
  const { currentSong, isPlaying, playSong } = usePlayer();

  return (
    <div className="w-full">
      <div className="grid grid-cols-[2rem_1fr_auto] items-center gap-4 border-b border-neutral-800 px-4 pb-2 text-xs uppercase tracking-wider text-neutral-400 md:grid-cols-[2rem_2fr_1.5fr_auto]">
        <span className="text-right">#</span>
        <span>Title</span>
        <span className={showAlbum ? 'hidden md:block' : 'hidden'}>Album</span>
        <HiClock className="h-4 w-4 justify-self-end" aria-label="Actions" />
      </div>
      <ol className="mt-2">
        {songs.map((song, i) => {
          const active = currentSong?.id === song.id;
          return (
            <li
              key={song.id}
              onDoubleClick={() => playSong(song, songs)}
              className="group grid grid-cols-[2rem_1fr_auto] items-center gap-4 rounded-md px-4 py-2 hover:bg-white/10 md:grid-cols-[2rem_2fr_1.5fr_auto]"
            >
              <span className="flex justify-end text-sm tabular-nums text-neutral-400">
                <button
                  onClick={() => playSong(song, songs)}
                  aria-label={active && isPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
                  className="flex h-5 w-5 items-center justify-center"
                >
                  {active && isPlaying ? (
                    <>
                      <span className="group-hover:hidden">
                        <Equalizer />
                      </span>
                      <TbPlayerPauseFilled className="hidden h-4 w-4 text-white group-hover:block" />
                    </>
                  ) : (
                    <>
                      <span className={`group-hover:hidden ${active ? 'text-violet-400' : ''}`}>
                        {i + 1}
                      </span>
                      <TbPlayerPlayFilled className="hidden h-4 w-4 text-white group-hover:block" />
                    </>
                  )}
                </button>
              </span>

              <div className="flex min-w-0 items-center gap-3">
                {showCover && (
                  <img
                    src={coverOf(song, 40)}
                    alt=""
                    loading="lazy"
                    className="h-10 w-10 shrink-0 rounded object-cover"
                  />
                )}
                <div className="min-w-0">
                  <p className={`truncate font-medium ${active ? 'text-violet-400' : 'text-white'}`}>
                    {song.title}
                  </p>
                  <p className="truncate text-sm text-neutral-400">
                    {song.description || song.album_title || '—'}
                  </p>
                </div>
              </div>

              <span className={showAlbum ? 'hidden min-w-0 md:block' : 'hidden'}>
                {song.album_id ? (
                  <Link
                    to={`/album/${song.album_id}`}
                    className="block truncate text-sm text-neutral-400 hover:text-white hover:underline"
                  >
                    {song.album_title || `Album #${song.album_id}`}
                  </Link>
                ) : (
                  <span className="text-sm text-neutral-500">—</span>
                )}
              </span>

              <span className="flex justify-end">
                <LikeButton songId={song.id} />
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
