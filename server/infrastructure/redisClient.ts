import Redis from 'ioredis';

const redisUrl = process.env.REDIS_URL;

export const redis = redisUrl ? new Redis(redisUrl) : null;

if (redis) {
  console.log('⚡ Redis client initialized successfully.');
  redis.on('error', (err) => {
    console.error('❌ Redis error:', err);
  });
} else {
  console.warn('⚠️ REDIS_URL not found. Falling back to in-memory (RAM-only) storage.');
}
