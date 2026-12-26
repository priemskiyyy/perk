import assert from "node:assert/strict";
import { ESLint } from "eslint";

const eslint = new ESLint();
const SOURCE = "packages/core/src/lint-probe.ts";
const ENTRY = "packages/core/src/index.ts";
const REACT = "packages/react/src/lint-probe.tsx";

const rejections = [
  ['import { value } from "./value";', "no-restricted-syntax"],
  ['import type { Value } from "../types";', "no-restricted-syntax"],
  ['const value = import("./value");', "no-restricted-syntax"],
  ['type Value = import("../value").Value;', "no-restricted-syntax"],
  ['export { value } from "src/value";', "no-restricted-syntax"],
  ['export * from "src/value";', "no-restricted-syntax", ENTRY],
  [
    "function value(flag) { if (flag) { return 1; } else { return 2; } }",
    "no-else-return",
  ],
  ["enum State { Ready }", "no-restricted-syntax"],
  ["switch (1) { default: break; }", "no-restricted-syntax"],
  ["void Promise.resolve();", "no-restricted-syntax"],
  ["let value = 0; value ||= 1;", "no-restricted-syntax"],
  ["let value = 0; value &&= 1;", "no-restricted-syntax"],
  ["let value; value ??= 1;", "no-restricted-syntax"],
  [
    "interface Value { key: string }",
    "@typescript-eslint/consistent-type-definitions",
  ],
  ["const value: any = 1;", "@typescript-eslint/no-explicit-any"],
  [
    "const value = 1 as number;",
    "@typescript-eslint/consistent-type-assertions",
  ],
  ["const value = <number>1;", "@typescript-eslint/consistent-type-assertions"],
  ["const value = [1] as const;", "no-restricted-syntax"],
  [
    "declare const signal: AbortSignal; signal.throwIfAborted();",
    "no-restricted-syntax",
  ],
  [
    "declare const signal: AbortSignal; const reason: unknown = signal.reason;",
    "no-restricted-syntax",
  ],
  ["const value: string | null = null; value!;", "no-restricted-syntax"],
  [
    "declare const ready: boolean; declare const run: () => void; ready && run();",
    "@typescript-eslint/no-unused-expressions",
  ],
  ["if (true) console.log(1);", "curly"],
  [
    "function value() {\n  const value = 1;\n  if (value) {\n    console.log(value);\n  }\n}",
    "padding-line-between-statements",
  ],
  [
    "function value() {\n  console.log(1);\n  const next = 1;\n\n  console.log(next);\n}",
    "padding-line-between-statements",
  ],
  [
    "function value() {\n  console.log(1);\n  return 1;\n}",
    "padding-line-between-statements",
  ],
  [
    'import { useState } from "react";\nexport const View = ({ open }: { open: boolean }) => {\n  if (open) {\n    useState(0);\n  }\n\n  return null;\n};',
    "react-hooks/rules-of-hooks",
    REACT,
  ],
];

const allowances = [
  ['export { value } from "src/value";', "no-restricted-syntax", ENTRY],
  [
    'export type { Value } from "src/types/Value";',
    "no-restricted-syntax",
    ENTRY,
  ],
  [
    'import { value } from "src/value";\nconsole.log(value);',
    "no-restricted-syntax",
  ],
  ["export type Value = { readonly key: string };", "no-restricted-syntax"],
  [
    "export const value = { key: 1 } satisfies Record<string, number>;",
    "no-restricted-syntax",
  ],
  [
    "export const value = { key: 1 } satisfies Record<string, number>;",
    "@typescript-eslint/consistent-type-assertions",
  ],
];

const getRules = async (code, filePath) => {
  const [result] = await eslint.lintText(code, { filePath });

  return new Set(result.messages.map((message) => message.ruleId));
};

for (const [code, rule, filePath = SOURCE] of rejections) {
  assert(
    (await getRules(code, filePath)).has(rule),
    `Missing lint rejection: ${rule} in ${filePath}: ${code}`,
  );
}

for (const [code, rule, filePath = SOURCE] of allowances) {
  assert(
    !(await getRules(code, filePath)).has(rule),
    `Unexpected lint rejection: ${rule} in ${filePath}: ${code}`,
  );
}

console.log(
  `Verified ${rejections.length} rejections and ${allowances.length} allowances.`,
);
