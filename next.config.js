/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  swcMinify: true,
  compress: true,
  webpack: (config) => {
    config.experiments = {
      topLevelAwait: true,
      layers: true,
    };
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
    };
    return config;
  },
  // Cloudflare Workers parity for the CORS headers declared in vercel.json.
  // Additive: the Vercel config is left untouched, and Next.js itself also
  // applies these headers for local `next dev` / `next start`.
  async headers() {
    return [
      {
        source: "/api/(.*)",
        headers: [
          { key: "Access-Control-Allow-Credentials", value: "true" },
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET,OPTIONS,PATCH,DELETE,POST,PUT" },
          {
            key: "Access-Control-Allow-Headers",
            value: "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/codeboard",
        destination: "https://codeboard.tech",
        permanent: true,
      },
      {
        source: "/discord",
        destination: "https://discord.gg/3JzDV9T5Fn",
        permanent: true,
      },
      {
        source: "/email",
        destination: "mailto:rahulmarban@gmail.com",
        permanent: true,
      },
      {
        source: "/support",
        destination: "https://discord.gg/3JzDV9T5Fn",
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
