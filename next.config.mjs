import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath,
  assetPrefix: basePath,
  images: {
    unoptimized: true,
  },
  webpack: (config, { isServer }) => {
    // Replace server-only Redis client with a null stub for browser/static builds
    config.resolve.alias[path.resolve(__dirname, 'server/infrastructure/redisClient')] =
      path.resolve(__dirname, 'utils/p2p/redisStub.ts');
    config.resolve.alias[path.resolve(__dirname, 'server/infrastructure/redisClient.ts')] =
      path.resolve(__dirname, 'utils/p2p/redisStub.ts');

    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        dns: false,
        ioredis: false,
      };
    }

    return config;
  },
};

export default nextConfig;
