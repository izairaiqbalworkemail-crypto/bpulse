import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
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
    port: 5174,
    fs: { allow: [fileURLToPath(new URL("../..", import.meta.url))] },
    proxy: {
      "/api": { target: "http://localhost:8080", changeOrigin: true },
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
});
