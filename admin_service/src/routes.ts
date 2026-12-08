import express from "express";
import { isAdmin, isAuth, uploadAudio, uploadImage } from "./middleware.js";
import {
  addAlbum,
  addSong,
  addThumbnail,
  deleteAlbum,
  deleteSong,
  getAlbums,
  getSongs,
} from "./controller.js";

const router = express.Router();

// Every admin route needs a logged-in admin; auth runs before multer so
// unauthenticated uploads are rejected without buffering the file.
router.use(isAuth, isAdmin);

router.get("/albums", getAlbums);
router.get("/songs", getSongs);
router.post("/album/new", uploadImage, addAlbum);
router.post("/song/new", uploadAudio, addSong);
router.post("/song/:id", uploadImage, addThumbnail);
router.delete("/album/:id", deleteAlbum);
router.delete("/song/:id", deleteSong);

export default router;
