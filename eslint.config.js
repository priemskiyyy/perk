import eslint from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import svelte from "eslint-plugin-svelte";
import vue from "eslint-plugin-vue";
import tseslint from "typescript-eslint";

const toRestrictions = (entries) =>
  entries.map(([selector, message]) => ({ selector, message }));

const bannedSyntax = toRestrictions([
  [
    "TSAsExpression[typeAnnotation.typeName.name='const']",
    "Do not use as const. Annotate the type, or use satisfies.",
  ],
  ["TSNonNullExpression", "Narrow nullable values before using them."],
  ["TSEnumDeclaration", "Use a string union instead of an enum."],
  ["SwitchStatement", "Use explicit conditional dispatch."],
  [
    "UnaryExpression[operator='void']",
    "Handle promise completion and failures explicitly.",
  ],
  ["AssignmentExpression[operator='??=']", "Use explicit assignment."],
  ["AssignmentExpression[operator='||=']", "Use explicit assignment."],
  ["AssignmentExpression[operator='&&=']", "Use explicit assignment."],
  ["ExportAllDeclaration", "List public exports explicitly."],
  [
    "MemberExpression[property.name='throwIfAborted']",
    "React Native's AbortSignal has no throwIfAborted(): check signal.aborted.",
  ],
  [
    "MemberExpression[object.name='signal'][property.name='reason']",
    "React Native's AbortSignal has no reason: reject with an Error of your own.",
  ],
]);

const relativeImports = toRestrictions([
  [
    "ImportDeclaration[source.value=/^[.]/]",
    "Use src/... imports or public package imports.",
  ],
  [
    "ExportNamedDeclaration[source.value=/^[.]/]",
    "Use src/... imports for public exports.",
  ],
  [
    "ImportExpression[source.value=/^[.]/]",
    "Use src/... imports for dynamic imports.",
  ],
  [
    "TSImportType[source.value=/^[.]/]",
    "Use src/... imports for imported types.",
  ],
]);

const reexports = toRestrictions([
  [
    "ExportNamedDeclaration[source]",
    "Keep explicit re-exports at public package entry points only.",
  ],
]);

const typescriptRules = {
  curly: ["error", "all"],
  "no-else-return": ["error", { allowElseIf: false }],
  "@typescript-eslint/consistent-type-imports": "error",
  "@typescript-eslint/consistent-type-definitions": ["error", "type"],
  "@typescript-eslint/consistent-type-assertions": [
    "error",
    { assertionStyle: "never" },
  ],
  "no-restricted-syntax": ["error", ...bannedSyntax, ...relativeImports],
};

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/.expo/**",
      "**/node_modules/**",
      ".artifacts/**",
      "docs/.vitepress/cache/**",
      ".pnpm-store/**",
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  ...vue.configs["flat/recommended"],
  ...svelte.configs.recommended,
  {
    files: ["**/*.{js,mjs,ts,tsx,vue,svelte}"],
    rules: {
      "padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "*", next: ["const", "let"] },
        { blankLine: "always", prev: ["const", "let"], next: "*" },
        {
          blankLine: "any",
          prev: ["singleline-const", "singleline-let"],
          next: ["singleline-const", "singleline-let"],
        },
        { blankLine: "always", prev: "*", next: "block-like" },
        { blankLine: "always", prev: "block-like", next: "*" },
        { blankLine: "always", prev: "*", next: "return" },
      ],
    },
  },
  {
    files: ["**/*.{ts,tsx,vue,svelte}"],
    rules: typescriptRules,
  },
  {
    files: ["packages/**/src/**/*.{ts,tsx,vue,svelte}"],
    ignores: [
      "packages/*/src/index.ts",
      "packages/adapters/*/src/index.ts",
      "packages/core/src/mock.ts",
      "packages/core/src/testing.ts",
      "packages/server/src/{drizzle,effect,hono,kysely,mock,pg,pglite,play,postgres,prisma,testing,web}.ts",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...bannedSyntax,
        ...relativeImports,
        ...reexports,
      ],
    },
  },
  {
    files: [
      "packages/{react,vue,solid,svelte}/src/types/Register.ts",
      "examples/*/src/types/Register.d.ts",
      "scripts/consumer/packages.contracts.tsx",
    ],
    rules: {
      "@typescript-eslint/consistent-type-definitions": "off",
      "@typescript-eslint/no-empty-object-type": "off",
    },
  },
  {
    files: [
      "packages/react/**/*.{ts,tsx}",
      "packages/devtools/src/react.{ts,tsx}",
      "examples/react/**/*.{ts,tsx}",
      "examples/server/**/*.{ts,tsx}",
      "examples/expo/**/*.{ts,tsx}",
    ],
    plugins: { "react-hooks": reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    files: ["**/*.vue"],
    rules: {
      "vue/multi-word-component-names": ["error", { ignores: ["Application"] }],
      "vue/singleline-html-element-content-newline": "off",
      "vue/max-attributes-per-line": "off",
      "vue/html-self-closing": "off",
    },
  },
  {
    files: ["**/*.{vue,svelte}", "**/*.svelte.ts"],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
        extraFileExtensions: [".vue", ".svelte"],
      },
    },
    rules: { "no-undef": "off" },
  },
  {
    files: ["**/*.{js,mjs}"],
    languageOptions: {
      globals: {
        process: "readonly",
        console: "readonly",
        URL: "readonly",
        fetch: "readonly",
        AbortSignal: "readonly",
      },
    },
  },
);
