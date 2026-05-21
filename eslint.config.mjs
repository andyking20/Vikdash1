import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value=/instagram_business_(?!account\\b)/]",
          message: "Do not use 'instagram_business_*' OAuth scopes. Standard Facebook Login/Graph API requires 'instagram_*' scopes (e.g. 'instagram_basic'). Using 'instagram_business_*' will cause 'Invalid Scopes' OAuth page load failures."
        },
        {
          selector: "TemplateElement[value.raw=/instagram_business_(?!account\\b)/]",
          message: "Do not use 'instagram_business_*' OAuth scopes. Standard Facebook Login/Graph API requires 'instagram_*' scopes (e.g. 'instagram_basic'). Using 'instagram_business_*' will cause 'Invalid Scopes' OAuth page load failures."
        }
      ]
    }
  }
]);

export default eslintConfig;
