import type { NextConfig } from "next";

// Development only: lets another device on your network load the dev server.
const devOrigin = process.env.DEV_ALLOWED_ORIGIN?.trim();

const nextConfig: NextConfig = {
  ...(devOrigin ? { allowedDevOrigins: [devOrigin] } : {}),
  experimental: {
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
};

export default nextConfig;
