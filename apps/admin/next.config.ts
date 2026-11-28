import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // @stackshop/ui and @stackshop/auth ship TypeScript source. Turbopack transpiles workspace
  // packages automatically; listing them keeps other bundlers consistent.
  transpilePackages: ["@stackshop/ui", "@stackshop/auth"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
