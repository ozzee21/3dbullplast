import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: [".ngrok-free.dev", ".ngrok-free.app"],
    proxy: {
      "/auth": "http://localhost:3000",
      "/orders": "http://localhost:3000",
      "/clients": "http://localhost:3000",
      "/printers": "http://localhost:3000",
      "/materials": "http://localhost:3000",
      "/users": "http://localhost:3000",
    },
  },
});