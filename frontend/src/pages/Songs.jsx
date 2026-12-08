import { useMemo, useState } from 'react';
import { HiMagnifyingGlass, HiXMark } from 'react-icons/hi2';
import { useLibrary } from '../contexts/LibraryContext';
import { AlbumCard, TrackList } from '../components/MusicItems';
import { EmptyState, ErrorState, SectionLoader } from '../components/States';

const matches = (query, ...fields) =>
  fields.some((f) => typeof f === 'string' && f.toLowerCase().includes(query));

const Songs = () => {
  const { songs, albums, loading, error, refresh } = useLibrary();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const filteredSongs = useMemo(
    () => (q ? songs.filter((s) => matches(q, s.title, s.description, s.album_title)) : songs),
    [songs, q]
  );
  const filteredAlbums = useMemo(
    () => (q ? albums.filter((a) => matches(q, a.title, a.description)) : []),
    [albums, q]
  );

  return (
    <div className="pt-4">
      <div className="relative mb-8 max-w-xl">
        <HiMagnifyingGlass className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="What do you want to listen to?"
          aria-label="Search songs and albums"
          className="w-full rounded-full border border-transparent bg-neutral-800 py-3 pl-12 pr-12 text-white placeholder-neutral-400 outline-none transition focus:border-white/30 focus:bg-neutral-700"
          autoFocus
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-neutral-400 hover:text-white"
            aria-label="Clear search"
          >
            <HiXMark className="h-5 w-5" />
          </button>
        )}
      </div>

      {loading ? (
        <SectionLoader label="Loading songs…" />
      ) : error ? (
        <ErrorState title="Couldn't load songs" message={error} onRetry={refresh} />
      ) : (
        <>
          {filteredAlbums.length > 0 && (
            <section className="mb-10">
              <h2 className="mb-4 text-2xl font-bold">Albums</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
                {filteredAlbums.map((album) => (
                  <AlbumCard key={album.id} album={album} />
                ))}
              </div>
            </section>
          )}

          <h2 className="mb-4 text-2xl font-bold">
            {q ? `Songs matching “${query.trim()}”` : 'All songs'}
            <span className="ml-2 text-base font-normal text-neutral-400">{filteredSongs.length}</span>
          </h2>
          {filteredSongs.length === 0 ? (
            <EmptyState
              icon="🔍"
              title={q ? 'No results found' : 'No songs yet'}
              message={q ? 'Check the spelling, or try a different keyword.' : 'Songs uploaded by admins will appear here.'}
            />
          ) : (
            <TrackList songs={filteredSongs} />
          )}
        </>
      )}
    </div>
  );
};

export default Songs;
