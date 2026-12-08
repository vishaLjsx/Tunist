import { useEffect, useState } from 'react';
import { adminAPI, getErrorMessage } from '../utils/api';
import { useToast } from '../contexts/ToastContext';
import { Spinner } from '../components/States';

const inputClass =
  'w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3.5 py-2.5 text-white placeholder-neutral-500 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-400/30';

const MAX_IMAGE_MB = 10;
const MAX_AUDIO_MB = 40;

const Label = ({ htmlFor, children }) => (
  <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-neutral-300">
    {children}
  </label>
);

const FileInput = ({ id, accept, file, onChange, hint }) => (
  <div>
    <input
      id={id}
      type="file"
      accept={accept}
      onChange={(e) => onChange(e.target.files?.[0] || null)}
      className="block w-full cursor-pointer text-sm text-neutral-400 file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-neutral-700 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-neutral-600"
    />
    <p className="mt-1 text-xs text-neutral-500">
      {file ? `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB` : hint}
    </p>
  </div>
);

const Progress = ({ value }) =>
  value > 0 ? (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-700">
      <div className="h-full bg-violet-400 transition-all" style={{ width: `${value}%` }} />
    </div>
  ) : null;

const tooBig = (file, maxMb) => file && file.size > maxMb * 1024 * 1024;

const emptyAlbum = { title: '', description: '', thumbnail: null };
const emptySong = { title: '', description: '', audio: null, thumbnail: null, albumId: '' };

/** Create albums and upload songs into any existing album. */
const UploadForm = ({ albums, onUploaded }) => {
  const toast = useToast();
  const [album, setAlbum] = useState(emptyAlbum);
  const [song, setSong] = useState(emptySong);
  const [albumBusy, setAlbumBusy] = useState(false);
  const [songBusy, setSongBusy] = useState(false);
  const [albumProgress, setAlbumProgress] = useState(0);
  const [songProgress, setSongProgress] = useState(0);
  const [formKey, setFormKey] = useState(0); // resets file inputs

  // Default the song's album to the newest one.
  useEffect(() => {
    if (!song.albumId && albums.length > 0) {
      setSong((s) => ({ ...s, albumId: String(albums[0].id) }));
    }
    if (song.albumId && !albums.some((a) => String(a.id) === song.albumId)) {
      setSong((s) => ({ ...s, albumId: albums[0] ? String(albums[0].id) : '' }));
    }
  }, [albums, song.albumId]);

  const progressHandler = (setter) => (e) => {
    if (e.total) setter(Math.round((e.loaded / e.total) * 100));
  };

  const submitAlbum = async (e) => {
    e.preventDefault();
    if (!album.title.trim()) return toast('Album title is required', 'error');
    if (!album.thumbnail) return toast('Please choose a cover image', 'error');
    if (tooBig(album.thumbnail, MAX_IMAGE_MB)) {
      return toast(`Cover image must be under ${MAX_IMAGE_MB} MB`, 'error');
    }

    setAlbumBusy(true);
    try {
      const { data } = await adminAPI.createAlbum(album, progressHandler(setAlbumProgress));
      toast(`Album “${data.album.title}” created`);
      setAlbum(emptyAlbum);
      setSong((s) => ({ ...s, albumId: String(data.album.id) }));
      setFormKey((k) => k + 1);
      await onUploaded();
    } catch (err) {
      toast(getErrorMessage(err, 'Could not create album'), 'error');
    } finally {
      setAlbumBusy(false);
      setAlbumProgress(0);
    }
  };

  const submitSong = async (e) => {
    e.preventDefault();
    if (!song.albumId) return toast('Create or choose an album first', 'error');
    if (!song.title.trim()) return toast('Song title is required', 'error');
    if (!song.audio) return toast('Please choose an audio file', 'error');
    if (tooBig(song.audio, MAX_AUDIO_MB)) {
      return toast(`Audio file must be under ${MAX_AUDIO_MB} MB`, 'error');
    }
    if (tooBig(song.thumbnail, MAX_IMAGE_MB)) {
      return toast(`Cover image must be under ${MAX_IMAGE_MB} MB`, 'error');
    }

    setSongBusy(true);
    try {
      const { data } = await adminAPI.createSong(song, progressHandler(setSongProgress));
      if (song.thumbnail) {
        try {
          await adminAPI.addSongThumbnail(data.song.id, song.thumbnail);
        } catch (err) {
          toast(getErrorMessage(err, 'Song saved, but the cover upload failed'), 'error');
        }
      }
      toast(`“${data.song.title}” uploaded`);
      setSong((s) => ({ ...emptySong, albumId: s.albumId }));
      setFormKey((k) => k + 1);
      await onUploaded();
    } catch (err) {
      toast(getErrorMessage(err, 'Could not upload song'), 'error');
    } finally {
      setSongBusy(false);
      setSongProgress(0);
    }
  };

  return (
    <div key={formKey} className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={submitAlbum} className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-900 p-5">
        <h3 className="text-lg font-bold">New album</h3>
        <div>
          <Label htmlFor="album-title">Title *</Label>
          <input
            id="album-title"
            className={inputClass}
            value={album.title}
            maxLength={255}
            onChange={(e) => setAlbum({ ...album, title: e.target.value })}
            placeholder="e.g. Midnight Drives"
          />
        </div>
        <div>
          <Label htmlFor="album-desc">Description</Label>
          <textarea
            id="album-desc"
            rows={2}
            className={inputClass}
            value={album.description}
            maxLength={255}
            onChange={(e) => setAlbum({ ...album, description: e.target.value })}
            placeholder="What's this album about?"
          />
        </div>
        <div>
          <Label htmlFor="album-cover">Cover image *</Label>
          <FileInput
            id="album-cover"
            accept="image/*"
            file={album.thumbnail}
            onChange={(f) => setAlbum({ ...album, thumbnail: f })}
            hint={`JPG/PNG/WebP, up to ${MAX_IMAGE_MB} MB`}
          />
        </div>
        <Progress value={albumProgress} />
        <button
          type="submit"
          disabled={albumBusy}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 font-semibold text-black transition hover:scale-[1.02] disabled:opacity-60"
        >
          {albumBusy && <Spinner className="h-4 w-4 border-neutral-300 border-t-black" />}
          {albumBusy ? `Creating… ${albumProgress}%` : 'Create album'}
        </button>
      </form>

      <form onSubmit={submitSong} className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-900 p-5">
        <h3 className="text-lg font-bold">Upload song</h3>
        <div>
          <Label htmlFor="song-album">Album *</Label>
          <select
            id="song-album"
            className={inputClass}
            value={song.albumId}
            onChange={(e) => setSong({ ...song, albumId: e.target.value })}
            disabled={albums.length === 0}
          >
            {albums.length === 0 && <option value="">Create an album first</option>}
            {albums.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="song-title">Title *</Label>
            <input
              id="song-title"
              className={inputClass}
              value={song.title}
              maxLength={255}
              onChange={(e) => setSong({ ...song, title: e.target.value })}
              placeholder="Song name"
            />
          </div>
          <div>
            <Label htmlFor="song-desc">Artist / description</Label>
            <input
              id="song-desc"
              className={inputClass}
              value={song.description}
              maxLength={255}
              onChange={(e) => setSong({ ...song, description: e.target.value })}
              placeholder="e.g. The Weeknd"
            />
          </div>
        </div>
        <div>
          <Label htmlFor="song-audio">Audio file *</Label>
          <FileInput
            id="song-audio"
            accept="audio/*"
            file={song.audio}
            onChange={(f) => setSong({ ...song, audio: f })}
            hint={`MP3/M4A/WAV, up to ${MAX_AUDIO_MB} MB`}
          />
        </div>
        <div>
          <Label htmlFor="song-cover">Cover image (optional)</Label>
          <FileInput
            id="song-cover"
            accept="image/*"
            file={song.thumbnail}
            onChange={(f) => setSong({ ...song, thumbnail: f })}
            hint="Defaults to the album cover"
          />
        </div>
        <Progress value={songProgress} />
        <button
          type="submit"
          disabled={songBusy || albums.length === 0}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-sky-500 px-4 py-2.5 font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {songBusy && <Spinner className="h-4 w-4 border-white/40 border-t-white" />}
          {songBusy ? `Uploading… ${songProgress}%` : 'Upload song'}
        </button>
      </form>
    </div>
  );
};

export default UploadForm;
