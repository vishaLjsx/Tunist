import { createClient } from "redis";
let client = null;
/**
 * Redis is an optional read-through cache. When REDIS_HOST is not set, or the
 * connection drops, every cache call becomes a no-op and requests go straight
 * to Postgres instead of crashing the service.
 */
export const connectRedis = async () => {
    const host = process.env.REDIS_HOST?.trim();
    if (!host) {
        console.log("REDIS_HOST not set; caching disabled");
        return;
    }
    client = createClient({
        password: process.env.REDIS_PASSWORD || undefined,
        socket: {
            host,
            port: Number(process.env.REDIS_PORT) || 11403,
            connectTimeout: 10000,
            // Back off up to 30s between retries instead of hammering the server.
            reconnectStrategy: (retries) => Math.min(retries * 500, 30000),
        },
    });
    // Without this listener a dropped connection emits an unhandled 'error' and kills the process.
    client.on("error", (err) => console.error("Redis error:", err.message));
    try {
        await client.connect();
        console.log("Connected to Redis");
    }
    catch (err) {
        console.error("Could not connect to Redis; caching disabled:", err.message);
    }
};
const ready = () => client !== null && client.isReady;
export const cache = {
    async get(key) {
        if (!ready())
            return null;
        try {
            const raw = await client.get(key);
            return raw ? JSON.parse(raw) : null;
        }
        catch {
            return null;
        }
    },
    async set(key, value, ttlSeconds = 1800) {
        if (!ready())
            return;
        try {
            await client.set(key, JSON.stringify(value), { EX: ttlSeconds });
        }
        catch {
            /* cache is best effort */
        }
    },
};
