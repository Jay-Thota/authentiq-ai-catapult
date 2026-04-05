import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /** Lets the dev server accept requests when the app is opened via ngrok (World ID / QR testing). */
  allowedDevOrigins: [
    "*.ngrok-free.app",
    "*.ngrok-free.dev",
    "*.ngrok.io",
    "*.ngrok.app",
  ],
};

export default nextConfig;
