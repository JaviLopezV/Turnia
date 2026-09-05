import { NextRequest, NextResponse } from "next/server";
import { Redis } from "@upstash/redis";

let redis: Redis | undefined;
const localBuckets = new Map<string, { count: number; expiresAt: number }>();

function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  redis ??= new Redis({ url, token });
  return redis;
}

function getIP(req: NextRequest) {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();

  const rip = req.headers.get("x-real-ip");
  if (rip) return rip.trim();

  return "unknown";
}

/**
 * Rate limit global (multi-instancia) usando Redis.
 * Ventana fija por buckets (windowMs).
 */
export async function rateLimitOr429(
  req: NextRequest,
  opts: { key: string; limit: number; windowMs: number },
): Promise<NextResponse | null> {
  const ip = getIP(req);
  const now = Date.now();

  const windowSec = Math.max(1, Math.ceil(opts.windowMs / 1000));
  const windowId = Math.floor(now / (windowSec * 1000)); // bucket fijo
  const redisKey = `rl:${opts.key}:${ip}:${windowId}`;

  let count: number;
  let retryAfterSec = windowSec;
  try {
    const client = getRedis();
    if (client) {
      count = await client.incr(redisKey);
      if (count === 1) await client.expire(redisKey, windowSec);
      if (count > opts.limit) {
        const ttl = await client.ttl(redisKey);
        if (ttl > 0) retryAfterSec = ttl;
      }
    } else if (
      process.env.NODE_ENV === "development" ||
      process.env.NODE_ENV === "test"
    ) {
      // Solo para desarrollo: los contadores no se comparten entre procesos.
      for (const [key, bucket] of localBuckets) {
        if (bucket.expiresAt <= now) localBuckets.delete(key);
      }
      const bucket = localBuckets.get(redisKey) ?? {
        count: 0,
        expiresAt: (windowId + 1) * windowSec * 1000,
      };
      count = ++bucket.count;
      localBuckets.set(redisKey, bucket);
      retryAfterSec = Math.max(1, Math.ceil((bucket.expiresAt - now) / 1000));
    } else {
      throw new Error("Missing Redis configuration");
    }
  } catch {
    console.error(
      "[Rate limit] Redis unavailable. Check UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.",
    );
    return NextResponse.json(
      { error: "RATE_LIMIT_UNAVAILABLE" },
      { status: 503, headers: { "Retry-After": "60" } },
    );
  }

  if (count > opts.limit) {
    return NextResponse.json(
      { error: "RATE_LIMITED", retryAfterSec },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSec),
        },
      },
    );
  }

  return null;
}
