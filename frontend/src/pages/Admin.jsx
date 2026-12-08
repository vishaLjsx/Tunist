import { useCallback, useEffect, useRef, useState } from 'react';
import { HiPhoto, HiTrash } from 'react-icons/hi2';
import UploadForm from './UploadForm';
import { adminAPI, getErrorMessage } from '../utils/api';
import { useLibrary } from '../contexts/LibraryContext';
import { useToast } from '../contexts/ToastContext';
import { ErrorState, SectionLoader, Spinner } from '../components/States';
import { coverOf, formatDate, thumb } from '../utils/helpers';

const TABS = [
  { id: 'upload', label: 'Upload' },
  { id: 'albums', label: 'Albums' },
  { id: 'songs', label: 'Songs' },
];

const StatCard = ({ label, value, gradient }) => (
  <div className={`rounded-xl bg-gradient-to-br ${gradient} p-5 shadow-lg`}>
    <p className="text-3xl font-black">{value}</p>
    <p className="text-sm text-white/80">{label}</p>
  </div>
);

const Admin = () => {
  const toast = useToast();
  const library = useLibrary();
  const [tab, setTab] = useState('upload');
  const [albums, setAlbums] = useState([]);
  const [songs, setSongs] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const coverInput = useRef(null);
  const [coverTarget, setCoverTarget] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const [albumRes, songRes] = await Promise.all([adminAPI.getAlbums(), adminAPI.getSongs()]);
      setAlbums(albumRes.data.albums || []);
      setSongs(songRes.data.songs || []);
      setStatus('ready');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load admin data'));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // After any change, refresh both the admin tables and the public library.
  const afterChange = useCallback(async () => {
    await Promise.all([load(), library.refresh()]);
  }, [load, library]);

  const deleteAlbum = async (album) => {
    const count = album.song_count ?? 0;
    if (!window.confirm(`Delete “${album.title}” and its ${count} song(s)? This cannot be undone.`)) return;
    setBusyId(`album-${album.id}`);
    try {
      await adminAPI.deleteAlbum(album.id);
      toast('Album deleted');
      await afterChange();
    } catch (err) {
      toast(getErrorMessage(err, 'Could not delete album'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const deleteSong = async (song) => {
    if (!window.confirm(`Delete “${song.title}”? This cannot be undone.`)) return;
    setBusyId(`song-${song.id}`);
    try {
      await adminAPI.deleteSong(song.id);
      toast('Song deleted');
      await afterChange();
    } catch (err) {
      toast(getErrorMessage(err, 'Could not delete song'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const pickCover = (song) => {
    setCoverTarget(song);
    coverInput.current?.click();
  };

  const uploadCover = async (file) => {
    if (!file || !coverTarget) return;
    setBusyId(`cover-${coverTarget.id}`);
    try {
      await adminAPI.addSongThumbnail(coverTarget.id, file);
      toast('Cover updated');
      await afterChange();
    } catch (err) {
      toast(getErrorMessage(err, 'Could not update cover'), 'error');
    } finally {
      setBusyId(null);
      setCoverTarget(null);
      if (coverInput.current) coverInput.current.value = '';
    }
  };

  const albumCover = (id) => albums.find((a) => a.id === id)?.thumbnail;

  return (
    <div className="pt-4">
      <h1 className="text-3xl font-bold">Admin Studio</h1>
      <p className="mt-1 text-neutral-400">Upload music and manage the Tunist library.</p>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:max-w-md">
        <StatCard label="Albums" value={albums.length} gradient="from-violet-600 to-violet-800" />
        <StatCard label="Songs" value={songs.length} gradient="from-sky-500 to-sky-700" />
      </div>

      <div className="mt-8 flex gap-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
              tab === t.id ? 'bg-white text-black' : 'bg-neutral-800 text-white hover:bg-neutral-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {status === 'loading' ? (
          <SectionLoader label="Loading library…" />
        ) : status === 'error' ? (
          <ErrorState title="Couldn't load admin data" message={error} onRetry={load} />
        ) : tab === 'upload' ? (
          <UploadForm albums={albums} onUploaded={afterChange} />
        ) : tab === 'albums' ? (
          albums.length === 0 ? (
            <p className="py-10 text-center text-neutral-400">No albums yet. Create one from the Upload tab.</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {albums.map((album) => (
                <div key={album.id} className="flex gap-4 rounded-xl border border-neutral-800 bg-neutral-900 p-3">
                  <img src={thumb(album.thumbnail, 80)} alt="" className="h-20 w-20 shrink-0 rounded-md object-cover" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="truncate font-semibold">{album.title}</p>
                    <p className="truncate text-sm text-neutral-400">
                      {album.song_count ?? 0} songs · {formatDate(album.created_at)}
                    </p>
                    <button
                      onClick={() => deleteAlbum(album)}
                      disabled={busyId !== null}
                      className="mt-auto flex items-center gap-1.5 self-start text-sm font-semibold text-red-400 hover:text-red-300 disabled:opacity-50"
                    >
                      {busyId === `album-${album.id}` ? <Spinner className="h-4 w-4" /> : <HiTrash className="h-4 w-4" />}
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : songs.length === 0 ? (
          <p className="py-10 text-center text-neutral-400">No songs yet. Upload one from the Upload tab.</p>
        ) : (
          <ul className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-900">
            {songs.map((song) => (
              <li key={song.id} className="flex items-center gap-3 p-3">
                <img
                  src={coverOf({ ...song, album_thumbnail: albumCover(song.album_id) }, 48)}
                  alt=""
                  className="h-12 w-12 shrink-0 rounded object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{song.title}</p>
                  <p className="truncate text-sm text-neutral-400">
                    {song.album_title || 'No album'}
                    {song.description && ` · ${song.description}`}
                  </p>
                </div>
                <button
                  onClick={() => pickCover(song)}
                  disabled={busyId !== null}
                  className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:opacity-50"
                  title="Change cover"
                >
                  {busyId === `cover-${song.id}` ? <Spinner className="h-4 w-4" /> : <HiPhoto className="h-4 w-4" />}
                  <span className="hidden sm:inline">Cover</span>
                </button>
                <button
                  onClick={() => deleteSong(song)}
                  disabled={busyId !== null}
                  className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-red-400 hover:bg-neutral-800 hover:text-red-300 disabled:opacity-50"
                  title="Delete song"
                >
                  {busyId === `song-${song.id}` ? <Spinner className="h-4 w-4" /> : <HiTrash className="h-4 w-4" />}
                  <span className="hidden sm:inline">Delete</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <input
        ref={coverInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => uploadCover(e.target.files?.[0])}
      />
    </div>
  );
};

export default Admin;
