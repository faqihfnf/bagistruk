import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// On Windows a lowercase drive letter in the working directory (e.g. from Git Bash) makes
// Vite resolve two copies of `vitest`, and every suite fails with "failed to find the
// current suite". Normalising the drive letter before workers start avoids it.
if (process.platform === "win32" && /^[a-z]:/.test(process.cwd())) {
  process.chdir(process.cwd().charAt(0).toUpperCase() + process.cwd().slice(1));
}

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
  },
});
