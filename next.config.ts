import { existsSync } from "node:fs";
import type { NextConfig } from "next";

/** Languages with a voice recording for the guided tour. The others get captions and ambient tones. */
const voices = ["en", "pl", "fr", "de"].filter((lang) => existsSync(`public/audio/briefing-${lang}.mp3`));

const nextConfig: NextConfig = {
  // The site has no server code, so it ships as plain files from Netlify's CDN.
  output: "export",
  reactStrictMode: true,
  env: { VOICE_LANGS: voices.join(",") },
};

export default nextConfig;
