import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import tryCatch from "./tryCatch.js";
import { User } from "./model.js";
import { ADMIN_EMAILS, JWT_EXPIRES_IN, JWT_SECRET } from "./config.js";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
const MAX_NAME_LENGTH = 60;
// Accounts created before emails were normalised may be stored mixed-case,
// so email lookups compare case-insensitively.
const CASE_INSENSITIVE = { locale: "en", strength: 2 };
const findByEmail = (email) => User.find({ email }).collation(CASE_INSENSITIVE).limit(5);
const signToken = (user) => jwt.sign({ _id: user._id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
const asString = (value) => (typeof value === "string" ? value.trim() : "");
export const registerUser = tryCatch(async (req, res) => {
    const name = asString(req.body?.name);
    const email = asString(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!name || !email || !password) {
        return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (name.length > MAX_NAME_LENGTH) {
        return res.status(400).json({ message: `Name must be ${MAX_NAME_LENGTH} characters or fewer` });
    }
    if (!EMAIL_RE.test(email)) {
        return res.status(400).json({ message: "Please enter a valid email address" });
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
        return res
            .status(400)
            .json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
    }
    if ((await findByEmail(email)).length > 0) {
        return res.status(409).json({ message: "An account with this email already exists" });
    }
    const user = await User.create({
        name,
        email,
        password: await bcrypt.hash(password, 10),
        // Role is never taken from the request body; admins are configured server-side.
        role: ADMIN_EMAILS.has(email) ? "admin" : "user",
        playlist: [],
    });
    res.status(201).json({
        message: "Account created successfully",
        user,
        token: signToken(user),
    });
});
export const loginUser = tryCatch(async (req, res) => {
    const email = asString(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
    }
    // Check every case-variant match (normally just one) against the password.
    let user = null;
    for (const candidate of await findByEmail(email)) {
        if (await bcrypt.compare(password, candidate.password)) {
            user = candidate;
            break;
        }
    }
    // Same message for unknown email and wrong password, so emails can't be enumerated.
    if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
    }
    if (ADMIN_EMAILS.has(email) && user.role !== "admin") {
        user.role = "admin";
        await user.save();
    }
    res.status(200).json({
        message: "Logged in successfully",
        user,
        token: signToken(user),
    });
});
export const myProfile = tryCatch(async (req, res) => {
    const user = req.user;
    res.json(user);
});
export const updateProfile = tryCatch(async (req, res) => {
    const user = req.user;
    const name = asString(req.body?.name);
    if (!name) {
        return res.status(400).json({ message: "Name is required" });
    }
    if (name.length > MAX_NAME_LENGTH) {
        return res.status(400).json({ message: `Name must be ${MAX_NAME_LENGTH} characters or fewer` });
    }
    user.name = name;
    await user.save();
    res.json({ message: "Profile updated", user });
});
export const getUserById = tryCatch(async (req, res) => {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: "Invalid user id" });
    }
    const user = await User.findById(id).select("name role createdAt");
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
});
/** Adds the song to the user's liked songs, or removes it if it is already there. */
export const toggleLikedSong = tryCatch(async (req, res) => {
    const user = req.user;
    const songId = String(req.params.id);
    if (!/^\d+$/.test(songId)) {
        return res.status(400).json({ message: "Invalid song id" });
    }
    const liked = user.playlist.includes(songId);
    const updated = await User.findByIdAndUpdate(user._id, liked ? { $pull: { playlist: songId } } : { $addToSet: { playlist: songId } }, { new: true }).select("-password");
    res.json({
        message: liked ? "Removed from Liked Songs" : "Added to Liked Songs",
        liked: !liked,
        user: updated,
    });
});
