import { neon } from "@neondatabase/serverless";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.DB_URL) {
  throw new Error("Missing required environment variable: DB_URL");
}

export const sql = neon(process.env.DB_URL);
