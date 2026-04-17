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
    // Ban raw fetch() in client-side code - must use authFetch()
    files: [
      "src/lib/hooks/**/*.ts",
      "src/lib/services/**/*.ts",
      "src/components/**/*.tsx",
      "src/app/**/*.tsx",
    ],
    ignores: [
      // These files legitimately need raw fetch for external URLs:
      "src/lib/auth-fetch.ts", // This IS the authFetch implementation
      "src/lib/image-upload.ts", // Uploads directly to R2 presigned URLs
      "src/lib/services/apns.service.ts", // Server-side: calls Apple Push servers
      "src/lib/auth-utils.ts", // Server-side: downloads external profile images
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.name='fetch']",
          message:
            "Use authFetch() from @/lib/auth-fetch instead of fetch(). This ensures auth headers are sent on iOS.",
        },
      ],
    },
  },
];

export default eslintConfig;
