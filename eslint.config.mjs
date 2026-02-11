import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // For CLIENT-SIDE files that make API calls, warn about raw fetch
    // This helps catch missing authFetch() usage for authenticated endpoints
    files: ["src/lib/hooks/**/*.ts", "src/components/**/*.tsx", "src/app/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "warn",
        {
          selector: "CallExpression[callee.name='fetch']",
          message:
            "Prefer authFetch() from @/lib/auth-fetch for /api calls. Raw fetch() won't include auth headers on iOS. Use eslint-disable-next-line if this is intentional (public endpoints, external URLs, keepalive).",
        },
      ],
    },
  },
];

export default eslintConfig;
