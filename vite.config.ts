import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vitest/config";

const port = 33601;

export default defineConfig({
  plugins: [react()],
  server: { port },
  preview: { port },
  test: { include: ["src/**/*.test.ts"] },
});
