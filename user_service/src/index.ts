import express, { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import cors from "cors";
import { MONGO_URI, PORT, buildCorsOptions } from "./config.js";
import userRoutes from "./routes.js";

const app = express();

// Render/Vercel sit behind a proxy; needed so rate limiting sees the real client IP.
app.set("trust proxy", 1);
app.use(cors(buildCorsOptions()));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.send("Tunist user service is running");
});

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "user",
    db: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

// Answer immediately with a clear 503 while MongoDB is unreachable, instead of
// letting queries hang for 10s and fail with a generic 500.
app.use("/api/v1", (_req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      message: "Our database is temporarily unavailable. Please try again in a minute.",
    });
    return;
  }
  next();
});

app.use("/api/v1", userRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  // Malformed JSON bodies come through here as SyntaxError with status 400.
  const status = (err as { status?: number })?.status;
  if (status && status >= 400 && status < 500) {
    res.status(status).json({ message: "Invalid request" });
    return;
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "Something went wrong, please try again" });
});

const DB_RETRY_MS = 15000;

// Start serving right away and keep retrying the database in the background,
// so a DB outage never blocks a deploy and the service recovers on its own.
const connectWithRetry = async (): Promise<void> => {
  try {
    const conn = await mongoose.connect(MONGO_URI, {
      dbName: "Spotify",
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (e) {
    console.error(
      `MongoDB connection failed (${(e as Error).message}); retrying in ${DB_RETRY_MS / 1000}s`
    );
    setTimeout(connectWithRetry, DB_RETRY_MS);
  }
};

app.listen(PORT, () => {
  console.log(`User service running on port ${PORT}`);
  connectWithRetry();
});
