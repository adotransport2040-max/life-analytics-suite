import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const SUPABASE_URL = "https://gjdddjfgzbtxoizzflsx.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdqZGRkamZnemJ0eG9penpmbHN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg2NDgyNjksImV4cCI6MjA5NDIyNDI2OX0.Nb-pnZ9oHpxI5WqiMyP58eZwRuAH3OvX1vaQpxx9Zto";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(SUPABASE_URL),
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(SUPABASE_ANON_KEY),
    },
    server: {
      allowedHosts: true,
      watch: {
        ignored: ["**/.cache/**", "**/node_modules/**"],
      },
    },
  },
});
