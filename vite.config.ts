import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages serves the site at https://theforceshift.github.io/papi-mami/
export default defineConfig({
  base: "/papi-mami/",
  plugins: [react()],
});
