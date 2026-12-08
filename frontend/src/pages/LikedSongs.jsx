import { Link } from 'react-router-dom';
import { HiHeart } from 'react-icons/hi2';
import { useAuth } from '../contexts/AuthContext';
import { useLibrary } from '../contexts/LibraryContext';
import { PlayButton, TrackList } from '../components/MusicItems';
import { EmptyState, ErrorState, SectionLoader } from '../components/States';

const LikedSongs = () => {
  const { user, likedIds } = useAuth();
  const { songs, loading, error, refresh } = useLibrary();

  // Keep the order the user liked them in (most recent first).
  const order = (user?.playlist || []).map(String);
  const liked = songs
    .filter((s) => likedIds.has(String(s.id)))
    .sort((a, b) => order.indexOf(String(b.id)) - order.indexOf(String(a.id)));

  return (
    <div>
      <div className="-mx-4 flex flex-col items-center gap-6 bg-gradient-to-b from-violet-800/60 to-transparent px-4 pb-6 pt-8 sm:-mx-6 sm:flex-row sm:items-end sm:px-6">
        <div className="flex h-48 w-48 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-violet-700 via-violet-500 to-sky-300 shadow-2xl sm:h-56 sm:w-56">
          <HiHeart className="h-20 w-20 text-white" />
        </div>
        <div className="text-center sm:text-left">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-300">Playlist</p>
          <h1 className="mt-2 text-4xl font-black sm:text-6xl">Liked Songs</h1>
          <p className="mt-3 text-sm text-neutral-300">
            {user?.name} · {liked.length} {liked.length === 1 ? 'song' : 'songs'}
          </p>
        </div>
      </div>

      <div className="py-6">
        <PlayButton songs={liked} size="h-14 w-14" iconSize="h-6 w-6" />
      </div>

      {loading ? (
        <SectionLoader />
      ) : error ? (
        <ErrorState title="Couldn't load songs" message={error} onRetry={refresh} />
      ) : liked.length === 0 ? (
        <EmptyState
          icon="💜"
          title="Songs you like will appear here"
          message="Save songs by tapping the heart icon."
          action={
            <Link to="/songs" className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black">
              Find songs
            </Link>
          }
        />
      ) : (
        <TrackList songs={liked} />
      )}
    </div>
  );
};

export default LikedSongs;
