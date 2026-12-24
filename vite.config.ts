import { defineConfig } from "vitest/config";

// Production build: hashed assets (immutable cache), Phaser split into its own chunk (cached across releases), no source maps in dist (kept out of the public bundle).
export default defineConfig({
  base: "./",
  build: {
    target: "es2022", sourcemap: false, assetsDir: "app", chunkSizeWarningLimit: 1800,
    rollupOptions: { output: { manualChunks: (id) => (id.includes("node_modules/phaser") ? "phaser" : undefined) } },
  },
  server: { host: "127.0.0.1", port: 5173 },
  test: { include: ["tests/**/*.test.ts"], exclude: ["node_modules/**", ".backend/**", "dist/**"], testTimeout: 60000, hookTimeout: 120000 },
});
