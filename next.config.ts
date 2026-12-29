import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The site has no server code, so it ships as plain files from Netlify's CDN.
  output: "export",
  reactStrictMode: true,
};

export default nextConfig;
