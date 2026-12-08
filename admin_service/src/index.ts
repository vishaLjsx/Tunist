import express, { NextFunction, Request, Response } from "express";
import dotenv from "dotenv";
import cors from "cors";
import multer from "multer";
import adminRoutes from "./routes.js";
import { initDB } from "./config/db.js";
import { connectRedis } from "./config/redis.js";
import { configureCloudinary } from "./config/cloudinary.js";
import { buildCorsOptions } from "./config/cors.js";
import { HttpError } from "./middleware.js";

dotenv.config();
configureCloudinary();

const app = express();
const port = Number(process.env.PORT) || 4000;

app.use(cors(buildCorsOptions()));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.send("Tunist admin service is running");
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "admin" });
});

// Only /api/v1 routes require an admin; health checks above stay public.
app.use("/api/v1", adminRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE" ? "File is too large" : `Upload error: ${err.message}`;
    res.status(400).json({ message });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message });
    return;
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "Something went wrong, please try again" });
});

const start = async () => {
  try {
    await initDB();
  } catch (e) {
    console.error("Database initialisation failed:", e);
    process.exit(1);
  }
  app.listen(port, () => {
    console.log(`Admin service running on port ${port}`);
  });
  connectRedis();
};

start();
