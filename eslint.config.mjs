import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Receipt, QRIS, and proof images are user uploads served from R2 presigned URLs or
      // local blob previews; Next image optimization is not available on Workers without an
      // IMAGES binding, so plain <img> with explicit dimensions is intentional.
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    ".open-next/**",
    ".wrangler/**",
    "next-env.d.ts",
    "cloudflare-env.d.ts",
    "docs/reference/**",
    "e2e/node_modules/**",
    "e2e/.tmp/**",
  ]),
]);

export default eslintConfig;
