import dotenv from "dotenv";
dotenv.config();
const required = (...names) => {
    for (const name of names) {
        const value = process.env[name]?.trim();
        if (value)
            return value;
    }
    throw new Error(`Missing required environment variable: ${names.join(" or ")}`);
};
export const PORT = Number(process.env.PORT) || 3000;
export const MONGO_URI = required("MONGO_URI");
export const JWT_SECRET = required("JWT_SEC", "JWT_SECRET");
export const JWT_EXPIRES_IN = (process.env.JWT_EXPIRES_IN || "7d");
/** Emails listed here are given the admin role when they sign up or log in. */
export const ADMIN_EMAILS = new Set((process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean));
/**
 * CORS_ORIGINS is an optional comma-separated allowlist, e.g.
 * "https://tunist.vercel.app,*.vercel.app,http://localhost:5173".
 * When unset, every origin is allowed. That is safe here because auth uses a
 * header token, not cookies, so a foreign site cannot ride on a user's session.
 */
export const buildCorsOptions = () => {
    const patterns = (process.env.CORS_ORIGINS || "")
        .split(",")
        .map((o) => o.trim().replace(/\/$/, ""))
        .filter(Boolean);
    const matches = (origin) => patterns.some((p) => {
        if (p === "*" || p === origin)
            return true;
        if (p.startsWith("*.")) {
            try {
                return new URL(origin).hostname.endsWith(p.slice(1));
            }
            catch {
                return false;
            }
        }
        return false;
    });
    return {
        origin: patterns.length === 0 ? true : (origin, cb) => cb(null, !origin || matches(origin)),
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "token"],
        maxAge: 86400,
    };
};
