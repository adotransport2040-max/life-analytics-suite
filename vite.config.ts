import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  server: {
    watch: {
      ignored: ["**/.cache/**", "**/node_modules/**"],
    },
  },
});
