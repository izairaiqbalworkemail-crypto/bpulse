import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

export default defineConfig(({command}) => ({
  base: command === "build" ? "/studio/" : "/",
  root: "apps/studio",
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
    host: "127.0.0.1",
    port: 5174,
    fs: { allow: [fileURLToPath(new URL("../..", import.meta.url))] },
    proxy: {
      // Keep the original Host so the API's same-origin check matches the
      // browser's Origin. Rewriting it would reject every write in development.
      "/api": { target: process.env.BPULSE_API_TARGET ?? "http://127.0.0.1:8080", changeOrigin: false },
    },
  },
  build: {
    outDir: "dist/studio",
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: { manualChunks: { react: ["react", "react-dom"] } },
    },
  },
}));
