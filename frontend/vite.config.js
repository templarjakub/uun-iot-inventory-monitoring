import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Frontendové routes (/stockOverview, /configuration, …) mají stejné názvy
// jako backendové commandy (/stockOverview/load, …). Aby se nepletly,
// volá frontend backend přes prefix /api, který dev server přeposílá
// na NestJS backend a prefix odstraní.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const backendUrl = env.BACKEND_URL || "http://localhost:3000";

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        "/api": {
          target: backendUrl,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, "")
        }
      }
    }
  };
});
