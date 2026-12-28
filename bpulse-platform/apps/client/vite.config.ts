import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

// The API is served from the same origin in production; in development it
// is proxied so cookies are first-party and the client needs no CORS.
export default defineConfig({
  root: "apps/client",
  plugins: [react()],
  resolve: {
    alias: {
      "@api": fileURLToPath(new URL("../../packages/api-client/src/index.ts", import.meta.url)),
      "@ui": fileURLToPath(new URL("../../packages/ui/src/index.tsx", import.meta.url)),
      "@tokens": fileURLToPath(new URL("../../packages/design-tokens/tokens.css", import.meta.url)),
      "@styles": fileURLToPath(new URL("../../packages/ui/src/styles.css", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    fs: { allow: [fileURLToPath(new URL("../..", import.meta.url))] },
    proxy: {
      "/api": { target: "http://localhost:8080", changeOrigin: true },
    },
  },
  build: {
    outDir: "dist/client",
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        // Route-level chunks: the shell loads first, the inbox and project
        // views are fetched on demand.
        manualChunks: { react: ["react", "react-dom"] },
      },
    },
  },
});
