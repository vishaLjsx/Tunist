import { useLibrary } from '../contexts/LibraryContext';
import { AlbumCard } from '../components/MusicItems';
import { EmptyState, ErrorState, SectionLoader } from '../components/States';

const Albums = () => {
  const { albums, loading, error, refresh } = useLibrary();

  return (
    <div className="pt-4">
      <h1 className="mb-6 text-3xl font-bold">Albums</h1>
      {loading ? (
        <SectionLoader label="Loading albums…" />
      ) : error ? (
        <ErrorState title="Couldn't load albums" message={error} onRetry={refresh} />
      ) : albums.length === 0 ? (
        <EmptyState icon="💿" title="No albums yet" message="Albums uploaded by admins will appear here." />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {albums.map((album) => (
            <AlbumCard key={album.id} album={album} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Albums;
