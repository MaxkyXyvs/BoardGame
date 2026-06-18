"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.redis = void 0;
const ioredis_1 = __importDefault(require("ioredis"));
const redisUrl = process.env.REDIS_URL;
exports.redis = redisUrl ? new ioredis_1.default(redisUrl) : null;
if (exports.redis) {
    console.log('⚡ Redis client initialized successfully.');
    exports.redis.on('error', (err) => {
        console.error('❌ Redis error:', err);
    });
}
else {
    console.warn('⚠️ REDIS_URL not found. Falling back to in-memory (RAM-only) storage.');
}
