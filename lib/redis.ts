import { Redis } from "@upstash/redis";

export const redis = Redis.fromEnv({
  keepAlive: true,
  enableAutoPipelining: true,
  signal: () => AbortSignal.timeout(1500),
  retry: {
    retries: 1,
    backoff: (retryCount) => retryCount * 100,
  },
});
