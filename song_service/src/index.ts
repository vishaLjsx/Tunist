import express, { NextFunction, Request, Response } from "express";
import dotenv from "dotenv";
import cors from "cors";
import songRoutes from "./routes.js";
import { buildCorsOptions } from "./config/cors.js";
import { connectRedis } from "./config/redis.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(cors(buildCorsOptions()));
app.use(express.json());

app.get("/", (_req, res) => {
  res.send("Tunist song service is running");
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "song" });
});

app.use("/api/v1", songRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "Something went wrong, please try again" });
});

app.listen(port, () => {
  console.log(`Song service running on port ${port}`);
});

// Connect in the background so a slow or missing Redis never blocks startup.
connectRedis();
