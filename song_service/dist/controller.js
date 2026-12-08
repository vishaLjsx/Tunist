import { sql } from "./config/db.js";
import { cache } from "./config/redis.js";
import tryCatch from "./tryCatch.js";
// Cache keys are shared with admin_service, which deletes them after every write.
const ALBUMS_KEY = "albums";
const SONGS_KEY = "songs";
const albumSongsKey = (id) => `album_songs_${id}`;
const parseId = (value) => {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
};
export const getAllAlbums = tryCatch(async (_req, res) => {
    const cached = await cache.get(ALBUMS_KEY);
    if (cached) {
        res.json(cached);
        return;
    }
    const albums = await sql `
    SELECT a.*, COUNT(s.id)::int AS song_count
    FROM albums a
    LEFT JOIN songs s ON s.album_id = a.id
    GROUP BY a.id
    ORDER BY a.created_at DESC
  `;
    await cache.set(ALBUMS_KEY, albums);
    res.json(albums);
});
export const getAllSongs = tryCatch(async (_req, res) => {
    const cached = await cache.get(SONGS_KEY);
    if (cached) {
        res.json(cached);
        return;
    }
    // album_title / album_thumbnail let the UI show a cover for songs without their own thumbnail.
    const songs = await sql `
    SELECT s.*, a.title AS album_title, a.thumbnail AS album_thumbnail
    FROM songs s
    LEFT JOIN albums a ON s.album_id = a.id
    ORDER BY s.created_at DESC
  `;
    await cache.set(SONGS_KEY, songs);
    res.json(songs);
});
export const getAllSongOfAlbum = tryCatch(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) {
        return res.status(400).json({ message: "Invalid album id" });
    }
    const cached = await cache.get(albumSongsKey(id));
    if (cached) {
        res.json(cached);
        return;
    }
    const album = await sql `SELECT * FROM albums WHERE id = ${id}`;
    if (album.length === 0) {
        return res.status(404).json({ message: "Album not found" });
    }
    const songs = await sql `
    SELECT s.*, a.title AS album_title, a.thumbnail AS album_thumbnail
    FROM songs s
    LEFT JOIN albums a ON s.album_id = a.id
    WHERE s.album_id = ${id}
    ORDER BY s.created_at ASC
  `;
    const response = { album: album[0], songs };
    await cache.set(albumSongsKey(id), response);
    res.json(response);
});
export const getSingleSong = tryCatch(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) {
        return res.status(400).json({ message: "Invalid song id" });
    }
    const song = await sql `
    SELECT s.*, a.title AS album_title, a.thumbnail AS album_thumbnail
    FROM songs s
    LEFT JOIN albums a ON s.album_id = a.id
    WHERE s.id = ${id}
  `;
    if (song.length === 0) {
        return res.status(404).json({ message: "Song not found" });
    }
    res.json(song[0]);
});
