import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  root: "src",
  plugins: [react({ jsxRuntime: 'classic' }), tailwindcss()],
  publicDir: false,
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react") || id.includes("node_modules/react-dom") || id.includes("node_modules/react-router-dom") || id.includes("node_modules/convex/react") || id.includes("node_modules/valtio") || id.includes("node_modules/lucide-react") || id.includes("node_modules/@base-ui/react")) {
            return "vendor";
          }
        },
      },
    },
  },
});
