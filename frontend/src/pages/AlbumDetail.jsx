import { Link, useParams } from 'react-router-dom';
import { useLibrary } from '../contexts/LibraryContext';
import { PlayButton, TrackList } from '../components/MusicItems';
import { EmptyState, ErrorState, SectionLoader } from '../components/States';
import { formatDate, thumb } from '../utils/helpers';

const AlbumDetail = () => {
  const { id } = useParams();
  const { loading, error, refresh, getAlbum, getAlbumSongs } = useLibrary();

  if (loading) return <SectionLoader label="Loading album…" />;
  if (error) return <ErrorState title="Couldn't load this album" message={error} onRetry={refresh} />;

  const album = getAlbum(id);
  if (!album) {
    return (
      <EmptyState
        icon="💿"
        title="Album not found"
        message="It may have been removed."
        action={
          <Link to="/albums" className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black">
            Browse albums
          </Link>
        }
      />
    );
  }

  const songs = getAlbumSongs(album.id);

  return (
    <div>
      <div className="-mx-4 flex flex-col items-center gap-6 bg-gradient-to-b from-violet-900/50 to-transparent px-4 pb-6 pt-8 sm:-mx-6 sm:flex-row sm:items-end sm:px-6">
        <img
          src={thumb(album.thumbnail, 224)}
          alt={album.title}
          className="h-48 w-48 shrink-0 rounded-md object-cover shadow-2xl shadow-black/60 sm:h-56 sm:w-56"
        />
        <div className="min-w-0 text-center sm:text-left">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-300">Album</p>
          <h1 className="mt-2 break-words text-4xl font-black sm:text-6xl">{album.title}</h1>
          {album.description && <p className="mt-3 text-neutral-300">{album.description}</p>}
          <p className="mt-3 text-sm text-neutral-400">
            {songs.length} {songs.length === 1 ? 'song' : 'songs'}
            {album.created_at && ` · Added ${formatDate(album.created_at)}`}
          </p>
        </div>
      </div>

      <div className="py-6">
        <PlayButton songs={songs} size="h-14 w-14" iconSize="h-6 w-6" />
      </div>

      {songs.length === 0 ? (
        <EmptyState title="No songs in this album yet" />
      ) : (
        <TrackList songs={songs} showAlbum={false} showCover={false} />
      )}
    </div>
  );
};

export default AlbumDetail;
