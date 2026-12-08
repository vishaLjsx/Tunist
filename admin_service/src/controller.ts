import { Request, Response } from "express";
import tryCatch from "./tryCatch.js";
import { sql } from "./config/db.js";
import { invalidateCache } from "./config/redis.js";
import { destroyAssets, uploadBuffer } from "./config/cloudinary.js";

// Keys used by song_service's read cache.
const ALBUMS_KEY = "albums";
const SONGS_KEY = "songs";
const albumSongsKey = (id: number | string) => `album_songs_${id}`;

const MAX_TEXT = 255;

const parseId = (value: unknown): number | null => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

const validateText = (res: Response, title: string, description: string) => {
  if (!title) {
    res.status(400).json({ message: "Title is required" });
    return false;
  }
  if (title.length > MAX_TEXT || description.length > MAX_TEXT) {
    res.status(400).json({ message: `Title and description must be under ${MAX_TEXT} characters` });
    return false;
  }
  return true;
};

export const addAlbum = tryCatch(async (req: Request, res: Response) => {
  const title = text(req.body?.title);
  const description = text(req.body?.description);
  if (!validateText(res, title, description)) return;

  if (!req.file) {
    return res.status(400).json({ message: "Album cover image is required" });
  }

  const upload = await uploadBuffer(req.file.buffer, "albums", "image");
  const [album] = await sql`
    INSERT INTO albums (title, description, thumbnail)
    VALUES (${title}, ${description}, ${upload.secure_url})
    RETURNING *
  `;

  await invalidateCache(ALBUMS_KEY);
  res.status(201).json({ message: "Album created", album });
});

export const addSong = tryCatch(async (req: Request, res: Response) => {
  const title = text(req.body?.title);
  const description = text(req.body?.description);
  if (!validateText(res, title, description)) return;

  const albumId = parseId(req.body?.album);
  if (!albumId) {
    return res.status(400).json({ message: "Please choose an album for this song" });
  }

  const album = await sql`SELECT id FROM albums WHERE id = ${albumId}`;
  if (album.length === 0) {
    return res.status(404).json({ message: "Album not found" });
  }

  if (!req.file) {
    return res.status(400).json({ message: "Audio file is required" });
  }

  const upload = await uploadBuffer(req.file.buffer, "songs", "video");
  const [song] = await sql`
    INSERT INTO songs (title, description, audio, album_id)
    VALUES (${title}, ${description}, ${upload.secure_url}, ${albumId})
    RETURNING *
  `;

  await invalidateCache(SONGS_KEY, ALBUMS_KEY, albumSongsKey(albumId));
  res.status(201).json({ message: "Song added", song });
});

export const addThumbnail = tryCatch(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ message: "Invalid song id" });
  }

  const existing = await sql`SELECT * FROM songs WHERE id = ${id}`;
  if (existing.length === 0) {
    return res.status(404).json({ message: "Song not found" });
  }
  if (!req.file) {
    return res.status(400).json({ message: "Thumbnail image is required" });
  }

  const upload = await uploadBuffer(req.file.buffer, "thumbnails", "image");
  const [song] = await sql`
    UPDATE songs SET thumbnail = ${upload.secure_url}
    WHERE id = ${id}
    RETURNING *
  `;

  await destroyAssets([{ url: existing[0].thumbnail, type: "image" }]);
  await invalidateCache(SONGS_KEY, albumSongsKey(song.album_id));
  res.json({ message: "Thumbnail updated", song });
});

export const deleteAlbum = tryCatch(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ message: "Invalid album id" });
  }

  const album = await sql`SELECT * FROM albums WHERE id = ${id}`;
  if (album.length === 0) {
    return res.status(404).json({ message: "Album not found" });
  }

  const songs = await sql`DELETE FROM songs WHERE album_id = ${id} RETURNING audio, thumbnail`;
  await sql`DELETE FROM albums WHERE id = ${id}`;

  await destroyAssets([
    { url: album[0].thumbnail, type: "image" },
    ...songs.flatMap((s) => [
      { url: s.audio as string, type: "video" as const },
      { url: s.thumbnail as string | null, type: "image" as const },
    ]),
  ]);
  await invalidateCache(SONGS_KEY, ALBUMS_KEY, albumSongsKey(id));

  res.json({ message: "Album deleted", deletedSongs: songs.length });
});

export const deleteSong = tryCatch(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ message: "Invalid song id" });
  }

  const deleted = await sql`DELETE FROM songs WHERE id = ${id} RETURNING *`;
  if (deleted.length === 0) {
    return res.status(404).json({ message: "Song not found" });
  }

  const song = deleted[0];
  await destroyAssets([
    { url: song.audio, type: "video" },
    { url: song.thumbnail, type: "image" },
  ]);
  await invalidateCache(SONGS_KEY, ALBUMS_KEY, albumSongsKey(song.album_id));

  res.json({ message: "Song deleted" });
});

export const getAlbums = tryCatch(async (_req: Request, res: Response) => {
  const albums = await sql`
    SELECT a.*, COUNT(s.id)::int AS song_count
    FROM albums a
    LEFT JOIN songs s ON s.album_id = a.id
    GROUP BY a.id
    ORDER BY a.created_at DESC
  `;
  res.json({ albums });
});

export const getSongs = tryCatch(async (_req: Request, res: Response) => {
  const songs = await sql`
    SELECT s.*, a.title AS album_title
    FROM songs s
    LEFT JOIN albums a ON s.album_id = a.id
    ORDER BY s.created_at DESC
  `;
  res.json({ songs });
});
