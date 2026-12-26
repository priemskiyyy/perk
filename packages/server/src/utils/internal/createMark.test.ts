import { expect, test } from "vitest";

import { createMark } from "src/utils/internal/createMark";

test("a mark changes with a product, a plan and its name, and not with the order", () => {
  const plans = { premium: "pro", studio: { products: ["a", "b"] } };
  const mark = createMark(plans);

  const others = [
    { premium: "pro", studio: null },
    { premium: "pro", studio: { products: ["a", "c"] } },
    { plus: "pro", studio: { products: ["a", "b"] } },
    { premium: "pro", studio: { products: ["a", "b"] }, agency: null },
  ];

  expect(createMark({ studio: { products: ["a", "b"] }, premium: "pro" })).toBe(
    mark,
  );
  expect(new Set([mark, ...others.map(createMark)]).size).toBe(5);
  expect(mark).toMatch(/^[a-z0-9]{2,14}$/);
});
