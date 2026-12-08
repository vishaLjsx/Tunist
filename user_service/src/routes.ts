import express from "express";
import rateLimit from "express-rate-limit";
import {
  getUserById,
  loginUser,
  myProfile,
  registerUser,
  toggleLikedSong,
  updateProfile,
} from "./controller.js";
import { isAuth } from "./middleware.js";

const router = express.Router();

// Slow down credential stuffing / signup spam: 20 attempts per IP per 15 minutes.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many attempts, please try again in a few minutes" },
});

router.post("/user/register", authLimiter, registerUser);
router.post("/user/login", authLimiter, loginUser);
router.get("/user/me", isAuth, myProfile);
router.patch("/user/me", isAuth, updateProfile);
router.get("/user/:id", isAuth, getUserById);
router.post("/song/:id", isAuth, toggleLikedSong);

export default router;
