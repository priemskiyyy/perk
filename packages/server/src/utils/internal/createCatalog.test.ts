import { entitlement, limit } from "@priemskiyyy/perk";
import { describe, expect, test } from "vitest";

import { createCatalog } from "src/utils/internal/createCatalog";

const schema = {
  allQuotes: entitlement(),
  export: entitlement({ key: "pro_export" }),
  widgets: limit(),
};

const free = { allQuotes: false, export: false, widgets: 1 };

describe("createCatalog", () => {
  test("a plan has what it includes, and the best of all counts", () => {
    const { plans } = createCatalog(schema, {
      free,
      premium: { allQuotes: true, widgets: 5 },
      studio: { includes: ["premium"], export: true, widgets: 3 },
      agency: { includes: ["studio"], widgets: "unlimited" },
    });

    expect(plans.get("agency")).toEqual({
      brings: ["agency", "studio", "premium"],
      levels: new Map<string, unknown>([
        ["widgets", "unlimited"],
        ["export", true],
        ["allQuotes", true],
      ]),
    });
    expect(plans.get("studio")?.levels.get("widgets")).toBe(5);
  });

  test("a feature has the name that the app reads", () => {
    const { features } = createCatalog(schema, { free });

    expect([...features]).toEqual([
      ["allQuotes", { key: "allQuotes", free: false }],
      ["export", { key: "pro_export", free: false }],
      ["widgets", { key: "widgets", free: 1 }],
    ]);
  });

  test.each([
    [
      { free: { allQuotes: false, export: false } },
      'a whole number or "unlimited" for the limit "widgets"',
    ],
    [
      { free: { ...free, allQuotes: undefined } },
      'needs true or false for the entitlement "allQuotes"',
    ],
    [{ free, premium: { widgets: -1 } }, 'The plan "premium" needs a whole'],
    [{ free, premium: { widgets: true } }, 'The plan "premium" needs a whole'],
    [{ free, premium: { widgts: 5 } }, 'names "widgts", and the schema'],
    [{ free, premium: { toString: true } }, 'names "toString"'],
    [
      { free, premium: { includes: ["premum"] } },
      'The plan "premium" includes "premum", which is no paid plan.',
    ],
    [
      { free, premium: { includes: ["free"] } },
      'includes "free", which is no paid plan.',
    ],
    [{ free, premium: { includes: [5] } }, 'includes "5", which is no paid'],
    [
      { free, a: { includes: ["b"] }, b: { includes: ["a"] } },
      "The plans include each other: a > b > a.",
    ],
  ])("%j is refused", (plans, message) => {
    expect(() => createCatalog(schema, plans)).toThrow(message);
  });

  test("includes is no name for an entitlement", () => {
    expect(() =>
      createCatalog({ includes: entitlement() }, { free: { includes: true } }),
    ).toThrow('No entitlement or limit can be called "includes".');
  });
});
