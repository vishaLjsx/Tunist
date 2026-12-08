import { useCallback, useEffect, useMemo, useState } from 'react';
import { HiSparkles } from 'react-icons/hi2';
import { TbPlayerPlayFilled } from 'react-icons/tb';
import { getErrorMessage, recommendationAPI } from '../utils/api';
import { useLibrary } from '../contexts/LibraryContext';
import { usePlayer } from '../contexts/PlayerContext';
import { ErrorState, SectionLoader, Spinner } from '../components/States';

// The dataset has a few noisy labels ("pink", "true", ...); only offer real moods.
const MOODS = {
  joy: { label: 'Happy', emoji: '😊', gradient: 'from-amber-400 to-orange-500' },
  love: { label: 'Romantic', emoji: '💕', gradient: 'from-pink-500 to-rose-600' },
  sadness: { label: 'Sad', emoji: '😢', gradient: 'from-sky-600 to-indigo-700' },
  anger: { label: 'Angry', emoji: '😠', gradient: 'from-red-600 to-red-800' },
  fear: { label: 'Anxious', emoji: '😨', gradient: 'from-slate-500 to-slate-700' },
  surprise: { label: 'Surprised', emoji: '😮', gradient: 'from-emerald-500 to-teal-600' },
};

const EMPTY_FILTERS = {
  tempo_min: '',
  tempo_max: '',
  energy_min: '',
  energy_max: '',
  danceability_min: '',
  danceability_max: '',
};

/** The API has returned energy/danceability both as 0–1 and 0–100; normalise to %. */
const pct = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.round(n <= 1 ? n * 100 : n);
};

const num = (v) => (v === '' ? undefined : Number(v));

const RangeInputs = ({ label, unit, minKey, maxKey, filters, onChange, max }) => (
  <div>
    <p className="mb-1.5 text-sm font-medium text-neutral-300">
      {label} <span className="text-neutral-500">{unit}</span>
    </p>
    <div className="flex gap-2">
      {[minKey, maxKey].map((key, i) => (
        <input
          key={key}
          type="number"
          min={0}
          max={max}
          placeholder={i === 0 ? 'Min' : 'Max'}
          value={filters[key]}
          onChange={(e) => onChange(key, e.target.value)}
          className="w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-white placeholder-neutral-500 outline-none focus:border-violet-400"
        />
      ))}
    </div>
  </div>
);

const TrackCard = ({ song, onSimilar, libraryMatch, onPlay, highlight }) => (
  <div
    className={`rounded-lg border p-4 transition-colors ${
      highlight ? 'border-violet-400 bg-violet-500/10' : 'border-transparent bg-neutral-900 hover:bg-neutral-800'
    }`}
  >
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate font-semibold text-white">{song.song}</p>
        <p className="truncate text-sm text-neutral-400">{song.artist}</p>
      </div>
      {libraryMatch && (
        <button
          onClick={onPlay}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-500 text-black hover:scale-105"
          aria-label={`Play ${song.song} on Tunist`}
          title="Available on Tunist: play it"
        >
          <TbPlayerPlayFilled className="h-4 w-4" />
        </button>
      )}
    </div>
    <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
      {song.genre && song.genre !== 'Unknown' && (
        <span className="max-w-full truncate rounded-full bg-neutral-800 px-2 py-0.5 text-neutral-300">
          {song.genre.split(',')[0]}
        </span>
      )}
      {song.popularity != null && (
        <span className="rounded-full bg-neutral-800 px-2 py-0.5 text-neutral-300">★ {song.popularity}</span>
      )}
      {pct(song.energy) != null && (
        <span className="rounded-full bg-neutral-800 px-2 py-0.5 text-neutral-300">⚡ {pct(song.energy)}%</span>
      )}
      {pct(song.danceability) != null && (
        <span className="rounded-full bg-neutral-800 px-2 py-0.5 text-neutral-300">💃 {pct(song.danceability)}%</span>
      )}
      {song.tempo != null && (
        <span className="rounded-full bg-neutral-800 px-2 py-0.5 text-neutral-300">{Math.round(song.tempo)} BPM</span>
      )}
      {song.similarity_score != null && (
        <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-violet-300">
          {Math.round(song.similarity_score * 100)}% match
        </span>
      )}
    </div>
    {onSimilar && (
      <button onClick={onSimilar} className="mt-3 text-xs font-semibold text-neutral-400 hover:text-white">
        Find similar songs →
      </button>
    )}
  </div>
);

const MusicRecommendations = () => {
  const { songs: librarySongs } = useLibrary();
  const { playSong } = usePlayer();

  const [status, setStatus] = useState('loading');
  const [initError, setInitError] = useState('');
  const [moods, setMoods] = useState([]);
  const [modelInfo, setModelInfo] = useState(null);
  const [emotion, setEmotion] = useState('joy');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [similar, setSimilar] = useState({ reference: null, songs: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const init = useCallback(async () => {
    setStatus('loading');
    setInitError('');
    try {
      const [{ data: options }, info] = await Promise.all([
        recommendationAPI.options(),
        recommendationAPI.modelInfo().catch(() => null),
      ]);
      const available = (options.emotions || []).filter((e) => MOODS[e]);
      setMoods(available.length ? available : Object.keys(MOODS));
      if (available.length && !available.includes('joy')) setEmotion(available[0]);
      setModelInfo(info?.data ?? null);
      setStatus('ready');
    } catch (err) {
      setInitError(getErrorMessage(err, 'The recommendation engine is unavailable'));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    init();
  }, [init]);

  const libraryByTitle = useMemo(() => {
    const map = new Map();
    librarySongs.forEach((s) => map.set(s.title.trim().toLowerCase(), s));
    return map;
  }, [librarySongs]);
  const findInLibrary = (title) => libraryByTitle.get(String(title || '').trim().toLowerCase());

  const getRecommendations = async () => {
    setLoading(true);
    setError('');
    setSimilar({ reference: null, songs: [] });
    try {
      const { data } = await recommendationAPI.recommend(emotion, 12, {
        tempo_min: num(filters.tempo_min),
        tempo_max: num(filters.tempo_max),
        energy_min: num(filters.energy_min),
        energy_max: num(filters.energy_max),
        danceability_min: num(filters.danceability_min),
        danceability_max: num(filters.danceability_max),
      });
      if (data.error) throw new Error(data.error);
      setRecommendations(data.recommendations || []);
      if (!data.recommendations?.length) setError('No songs matched. Try loosening the filters.');
    } catch (err) {
      setError(err.response ? getErrorMessage(err) : err.message || getErrorMessage(err));
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  };

  const getSimilar = async (song) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await recommendationAPI.similar(song.artist, song.song, 6);
      setSimilar({ reference: song, songs: data.similar_songs || [] });
      setTimeout(() => document.getElementById('similar')?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not find similar songs'));
    } finally {
      setLoading(false);
    }
  };

  const playMatch = (title) => {
    const match = findInLibrary(title);
    if (match) playSong(match, [match]);
  };

  const totalSongs = modelInfo?.songs ?? modelInfo?.total_songs;
  const variance = modelInfo?.variance_explained ?? modelInfo?.explained_variance;
  const clusters = modelInfo?.clusters ?? modelInfo?.total_clusters;

  if (status === 'loading') return <SectionLoader label="Warming up the recommendation engine…" />;
  if (status === 'error') {
    return <ErrorState title="Mood Mix is offline" message={initError} onRetry={init} />;
  }

  return (
    <div className="pt-4">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-sky-500">
          <HiSparkles className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-3xl font-bold">Mood Mix</h1>
          <p className="text-sm text-neutral-400">
            Emotion-aware picks from a PCA + cosine-similarity model
            {totalSongs ? ` trained on ${Number(totalSongs).toLocaleString()} songs` : ''}.
          </p>
        </div>
      </div>
      {(variance || clusters) && (
        <p className="mt-2 text-xs text-neutral-500">
          {variance ? `${Math.round(variance * 100)}% variance explained` : ''}
          {variance && clusters ? ' · ' : ''}
          {clusters ? `${clusters} k-means clusters` : ''}
        </p>
      )}

      <h2 className="mb-3 mt-8 text-lg font-bold">How are you feeling?</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {moods.map((m) => {
          const mood = MOODS[m];
          const active = emotion === m;
          return (
            <button
              key={m}
              onClick={() => setEmotion(m)}
              aria-pressed={active}
              className={`relative overflow-hidden rounded-lg bg-gradient-to-br ${mood.gradient} p-4 text-left font-bold transition ${
                active ? 'ring-4 ring-white' : 'opacity-70 hover:opacity-100'
              }`}
            >
              <span className="text-3xl">{mood.emoji}</span>
              <span className="mt-2 block">{mood.label}</span>
            </button>
          );
        })}
      </div>

      <button
        onClick={() => setShowFilters((s) => !s)}
        className="mt-5 text-sm font-semibold text-neutral-400 hover:text-white"
        aria-expanded={showFilters}
      >
        {showFilters ? 'Hide' : 'Show'} fine-tuning filters
      </button>
      {showFilters && (
        <div className="mt-3 grid gap-4 rounded-xl border border-neutral-800 bg-neutral-900 p-4 sm:grid-cols-3">
          <RangeInputs label="Tempo" unit="(BPM)" minKey="tempo_min" maxKey="tempo_max" max={250} filters={filters} onChange={(k, v) => setFilters((f) => ({ ...f, [k]: v }))} />
          <RangeInputs label="Energy" unit="(0–100)" minKey="energy_min" maxKey="energy_max" max={100} filters={filters} onChange={(k, v) => setFilters((f) => ({ ...f, [k]: v }))} />
          <RangeInputs label="Danceability" unit="(0–100)" minKey="danceability_min" maxKey="danceability_max" max={100} filters={filters} onChange={(k, v) => setFilters((f) => ({ ...f, [k]: v }))} />
        </div>
      )}

      <button
        onClick={getRecommendations}
        disabled={loading}
        className="mt-6 flex items-center gap-2 rounded-full bg-white px-6 py-3 font-bold text-black transition hover:scale-105 disabled:opacity-60"
      >
        {loading && <Spinner className="h-4 w-4 border-neutral-300 border-t-black" />}
        {loading ? 'Finding songs…' : `Get ${MOODS[emotion]?.label.toLowerCase() ?? ''} songs`}
      </button>

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      {recommendations.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-2xl font-bold">
            {MOODS[emotion]?.emoji} Your {MOODS[emotion]?.label.toLowerCase()} mix
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {recommendations.map((song, i) => (
              <TrackCard
                key={`${song.artist}-${song.song}-${i}`}
                song={song}
                highlight={similar.reference === song}
                libraryMatch={Boolean(findInLibrary(song.song))}
                onPlay={() => playMatch(song.song)}
                onSimilar={() => getSimilar(song)}
              />
            ))}
          </div>
        </section>
      )}

      {similar.reference && (
        <section id="similar" className="mt-10">
          <h2 className="mb-4 text-2xl font-bold">
            Because you picked <span className="text-violet-400">{similar.reference.song}</span>
          </h2>
          {similar.songs.length === 0 ? (
            <p className="text-neutral-400">No similar songs found.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {similar.songs.map((song, i) => (
                <TrackCard
                  key={`${song.artist}-${song.song}-${i}`}
                  song={song}
                  libraryMatch={Boolean(findInLibrary(song.song))}
                  onPlay={() => playMatch(song.song)}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default MusicRecommendations;
