import { Link } from 'react-router-dom';
import { HiHeart, HiSparkles } from 'react-icons/hi2';
import { useAuth } from '../contexts/AuthContext';
import { useLibrary } from '../contexts/LibraryContext';
import { usePlayer } from '../contexts/PlayerContext';
import { AlbumCard, PlayButton, SongCard } from '../components/MusicItems';
import { EmptyState, ErrorState, SectionLoader } from '../components/States';
import { greeting, thumb } from '../utils/helpers';

const Section = ({ title, to, children }) => (
  <section className="mt-10">
    <div className="mb-4 flex items-end justify-between">
      <h2 className="text-2xl font-bold">{title}</h2>
      {to && (
        <Link to={to} className="text-sm font-semibold text-neutral-400 hover:text-white hover:underline">
          Show all
        </Link>
      )}
    </div>
    {children}
  </section>
);

const QuickTile = ({ to, image, icon, label, songs }) => (
  <Link
    to={to}
    className="group flex items-center gap-3 overflow-hidden rounded-md bg-white/5 pr-3 transition-colors hover:bg-white/15"
  >
    {image ? (
      <img src={thumb(image, 64)} alt="" className="h-16 w-16 shrink-0 object-cover shadow-lg" />
    ) : (
      <span className="flex h-16 w-16 shrink-0 items-center justify-center bg-gradient-to-br from-violet-600 to-sky-400">
        {icon}
      </span>
    )}
    <span className="min-w-0 flex-1 truncate font-semibold">{label}</span>
    {songs && songs.length > 0 && (
      <PlayButton songs={songs} size="h-10 w-10" iconSize="h-4 w-4" className="opacity-0 group-hover:opacity-100" />
    )}
  </Link>
);

const Dashboard = () => {
  const { user, likedIds } = useAuth();
  const { albums, songs, loading, error, refresh, getAlbumSongs } = useLibrary();
  const { playQueue } = usePlayer();

  const likedSongs = songs.filter((s) => likedIds.has(String(s.id)));
  const firstName = user?.name?.split(' ')[0] ?? '';

  return (
    <div className="pt-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">
            {greeting()}
            {firstName && `, ${firstName}`}
          </h1>
          <p className="mt-1 text-neutral-400">Pick up where you left off, or discover something new.</p>
        </div>
        {songs.length > 0 && (
          <button
            onClick={() => playQueue([...songs].sort(() => Math.random() - 0.5))}
            className="self-start rounded-full bg-white px-6 py-2.5 text-sm font-bold text-black transition hover:scale-105 sm:self-auto"
          >
            Shuffle all songs
          </button>
        )}
      </div>

      {loading ? (
        <SectionLoader label="Loading your music…" />
      ) : error ? (
        <ErrorState title="Couldn't load music" message={error} onRetry={refresh} />
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <QuickTile
              to="/liked"
              icon={<HiHeart className="h-6 w-6 text-white" />}
              label="Liked Songs"
              songs={likedSongs}
            />
            <QuickTile
              to="/recommendations"
              icon={<HiSparkles className="h-6 w-6 text-white" />}
              label="Mood Mix (AI picks)"
            />
            {albums.slice(0, 4).map((album) => (
              <QuickTile
                key={album.id}
                to={`/album/${album.id}`}
                image={album.thumbnail}
                label={album.title}
                songs={getAlbumSongs(album.id)}
              />
            ))}
          </div>

          {albums.length === 0 && songs.length === 0 ? (
            <EmptyState
              title="The library is empty"
              message="No albums have been uploaded yet. An admin can add music from the Admin Studio."
            />
          ) : (
            <>
              <Section title="Albums for you" to="/albums">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
                  {albums.slice(0, 6).map((album) => (
                    <AlbumCard key={album.id} album={album} />
                  ))}
                </div>
              </Section>

              <Section title="Recently added" to="/songs">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
                  {songs.slice(0, 12).map((song) => (
                    <SongCard key={song.id} song={song} queue={songs} />
                  ))}
                </div>
              </Section>

              {likedSongs.length > 0 && (
                <Section title="From your Liked Songs" to="/liked">
                  <div className="flex gap-4 overflow-x-auto pb-2">
                    {likedSongs.slice(0, 10).map((song) => (
                      <div key={song.id} className="w-40 shrink-0">
                        <SongCard song={song} queue={likedSongs} />
                      </div>
                    ))}
                  </div>
                </Section>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};

export default Dashboard;
