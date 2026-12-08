import { createClient } from "redis";
let client = null;
/**
 * Redis holds song_service's read cache. This service only deletes keys after
 * writes. When REDIS_HOST is unset or the connection is down, invalidation is
 * skipped and the cache simply expires on its own (30 min TTL).
 */
export const connectRedis = async () => {
    const host = process.env.REDIS_HOST?.trim();
    if (!host) {
        console.log("REDIS_HOST not set; cache invalidation disabled");
        return;
    }
    client = createClient({
        password: process.env.REDIS_PASSWORD || undefined,
        socket: {
            host,
            port: Number(process.env.REDIS_PORT) || 11403,
            connectTimeout: 10000,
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
        console.error("Could not connect to Redis:", err.message);
    }
};
export const invalidateCache = async (...keys) => {
    if (!client?.isReady || keys.length === 0)
        return;
    try {
        await client.del(keys);
    }
    catch (err) {
        console.error("Cache invalidation failed:", err.message);
    }
};
