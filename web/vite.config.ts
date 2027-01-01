import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const webRoot = dirname(fileURLToPath(import.meta.url));
const apiTarget = process.env.VITE_API_TARGET ?? "http://127.0.0.1:3001";

export default defineConfig({
  root: webRoot,
  plugins: [react()],
  resolve: {
    alias: {
      "@shared": resolve(webRoot, "../shared"),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    watch: {
      // 编辑器的原子写入可能在源码旁短暂生成临时目录；忽略它们，避免文件监视器被锁住。
      ignored: ["**/*.tmpdir/**", "**/*.tmp/**", "**/.git/**"],
    },
    proxy: {
      "/api": {
        target: apiTarget,
        changeOrigin: false,
      },
    },
  },
  build: {
    outDir: resolve(webRoot, "../dist/web"),
    emptyOutDir: true,
  },
});
