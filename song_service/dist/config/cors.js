/**
 * CORS_ORIGINS is an optional comma-separated allowlist, e.g.
 * "https://tunist.vercel.app,*.vercel.app,http://localhost:5173".
 * When unset, every origin is allowed. That is safe because auth uses a
 * header token, not cookies.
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
