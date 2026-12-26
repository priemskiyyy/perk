import { describe, expect, test } from "vitest";

import { perk, schema } from "src/shop.fixture";
import type { AccessRow } from "src/types/AccessRow";
import type { ActiveHeld } from "src/types/ActiveHeld";
import type { Held } from "src/types/Held";
import type { AccessRules } from "src/types/internal/AccessRules";
import { DAY } from "src/utils/constants/time";
import { createAnswer } from "src/utils/internal/createAnswer";
import { createCatalog } from "src/utils/internal/createCatalog";

const now = Date.parse("2026-06-01");

const rules: AccessRules = {
  catalog: createCatalog(schema, perk.options.plans),
  marks: new Map([
    ["phone", "p1"],
    ["web", "w1"],
  ]),
  sold: new Map([
    ["phone", ["premium"]],
    ["web", ["premium", "studio"]],
  ]),
  lateRenewal: DAY,
  testPurchases: "open",
};

const createHeld = (held: Partial<ActiveHeld> = {}): ActiveHeld => ({
  plan: "premium",
  status: "active",
  by: "purchase",
  ends: { at: new Date(now + DAY), then: "renews" },
  trouble: null,
  since: null,
  isTest: false,
  ...held,
});

const createRow = ({
  phone = [],
  web = [],
  asked = now,
}: {
  phone?: Held[];
  web?: Held[];
  asked?: number;
}): AccessRow => ({
  sources: {
    phone: { held: phone, asked, sold: "p1" },
    web: { held: web, asked, sold: "w1" },
  },
  told: null,
});

const answer = (row: AccessRow | null, other: Partial<AccessRules> = {}) =>
  createAnswer([row], { now, rules: { ...rules, ...other } });

describe("createAnswer", () => {
  test("nobody was asked: what could be better is unknown, and what cannot is known", () => {
    const free = createCatalog(schema, {
      free: { allQuotes: true, export: false, widgets: "unlimited" },
      studio: { export: true },
    });

    expect(answer(null).features).toEqual({
      allQuotes: { access: "unknown" },
      export: { access: "unknown" },
      widgets: { access: "unknown" },
    });
    expect(answer(null, { catalog: free }).features).toEqual({
      allQuotes: { access: "granted", from: null },
      export: { access: "unknown" },
      widgets: { access: "granted", limit: "unlimited", from: null, plans: [] },
    });
  });

  test("a renewal may be late by a day, and a cancellation by nothing", () => {
    const at = new Date(now - DAY + 1);
    const late = createHeld({ ends: { at, then: "renews" } });
    const canceled = createHeld({ ends: { at, then: "closes" } });

    const tooLate = createHeld({
      ends: { at: new Date(now - DAY), then: "renews" },
    });

    expect(answer(createRow({ web: [late] })).plans).toHaveLength(1);
    expect(answer(createRow({ web: [canceled] })).plans).toHaveLength(0);
    expect(answer(createRow({ web: [tooLate] }))).toMatchObject({
      plans: [],
      was: [{ because: "ended", at: new Date(now - DAY), returns: null }],
    });
  });

  test("a renewal that nobody could ask about since is unknown, and over only once the shop said so", () => {
    const due = createHeld({
      ends: { at: new Date(now - DAY), then: "renews" },
    });

    const canceled = createHeld({
      ends: { at: new Date(now - DAY), then: "closes" },
    });

    const before = { asked: now - 1 };

    expect(answer(createRow({ web: [due], ...before }))).toMatchObject({
      features: { allQuotes: { access: "unknown" } },
      plans: [],
      was: [],
      missing: ["web"],
    });
    expect(answer(createRow({ web: [canceled], ...before }))).toMatchObject({
      features: { allQuotes: { access: "denied" } },
      was: [{ because: "ended" }],
      missing: [],
    });
    expect(answer(createRow({ web: [due], asked: now }))).toMatchObject({
      features: { allQuotes: { access: "denied" } },
      was: [{ because: "ended" }],
      missing: [],
    });
  });

  test("a doubt about one plan is no doubt about the others that the shop sells", () => {
    const due = createHeld({
      ends: { at: new Date(now - DAY), then: "renews" },
    });

    const { features } = answer(createRow({ web: [due], asked: 1 }));

    expect(features).toMatchObject({
      allQuotes: { access: "unknown" },
      export: { access: "denied" },
    });
  });

  test("a renewal that counts for nothing makes nothing unknown", () => {
    const ends: ActiveHeld["ends"] = {
      at: new Date(now - DAY),
      then: "renews",
    };

    const test = createHeld({ ends, isTest: true });
    const gone = createHeld({ ends, plan: "gold" });
    const row = createRow({ web: [test, gone], asked: 1 });

    expect(answer(row, { testPurchases: "ignore" }).missing).toEqual([]);
  });

  test("the end is the first moment outside", () => {
    const held = createHeld({ ends: { at: new Date(now), then: "closes" } });

    expect(answer(createRow({ web: [held] })).plans).toEqual([]);
  });

  test("whoever has no trouble comes first, and then whoever lasts longest", () => {
    const { plans } = answer(
      createRow({
        phone: [createHeld({ trouble: "payment", ends: null })],
        web: [createHeld(), createHeld({ by: "gift", ends: null })],
      }),
    );

    expect(plans.map(({ by, trouble }) => [by, trouble])).toEqual([
      ["gift", null],
      ["purchase", null],
      ["purchase", "payment"],
    ]);
  });

  test("a plan that is in no catalog opens nothing", () => {
    const row = createRow({ web: [createHeld({ plan: "gold" })] });

    expect(answer(row).plans).toEqual([]);
  });

  test("a denied one says what they had, the latest first", () => {
    const row = createRow({
      phone: [
        {
          plan: "premium",
          status: "over",
          because: "refunded",
          at: new Date(now - 9 * DAY),
          returns: null,
        },
      ],
      web: [
        {
          plan: "studio",
          status: "over",
          because: "paused",
          at: new Date(now - DAY),
          returns: new Date(now + DAY),
        },
      ],
    });

    expect(answer(row).features.allQuotes).toMatchObject({
      access: "denied",
      was: { source: "web", because: "paused" },
    });
  });

  test("a limit of nothing is a no, and says which plans have more", () => {
    const { plans } = perk.options;

    const catalog = createCatalog(schema, {
      ...plans,
      free: { ...plans.free, widgets: 0 },
    });

    expect(answer(createRow({}), { catalog }).features.widgets).toEqual({
      access: "denied",
      because: "plan",
      plans: ["premium", "studio"],
      was: null,
    });
  });

  test("what everybody has comes from no plan, also for whoever pays", () => {
    const { plans } = perk.options;

    const catalog = createCatalog(schema, {
      ...plans,
      free: { allQuotes: true, export: false, widgets: 5 },
    });

    const row = createRow({ web: [createHeld()] });

    expect(answer(row, { catalog }).features).toMatchObject({
      allQuotes: { access: "granted", from: null },
      widgets: { access: "granted", limit: 5, from: null },
    });
  });

  test("of two that open the same, the one that is paid comes first", () => {
    const late = createHeld({ trouble: "payment", ends: null });
    const paid = createHeld();

    const listSources = (row: AccessRow) =>
      answer(row).plans.map(({ source }) => source);

    expect(listSources(createRow({ phone: [late], web: [paid] }))).toEqual([
      "web",
      "phone",
    ]);
    expect(listSources(createRow({ phone: [paid], web: [late] }))).toEqual([
      "phone",
      "web",
    ]);
  });

  test("a card that failed until the patience was over is why it is over", () => {
    const end = new Date(now - 2 * DAY);

    const row = createRow({
      web: [
        createHeld({ trouble: "payment", ends: { at: end, then: "renews" } }),
      ],
    });

    expect(answer(row).was).toEqual([
      {
        source: "web",
        plan: "premium",
        because: "payment",
        at: end,
        returns: null,
      },
    ]);
  });

  test("the past comes with the latest first, and what has no day comes last", () => {
    const createOver = (days: number | null): Held => ({
      plan: "premium",
      status: "over",
      because: "ended",
      at: days === null ? null : new Date(now - days * DAY),
      returns: null,
    });

    const row = createRow({
      phone: [createOver(null), createOver(5)],
      web: [createOver(1), createOver(9)],
    });

    expect(
      answer(row).was.map(({ at }) =>
        at === null ? null : (now - at.getTime()) / DAY,
      ),
    ).toEqual([1, 5, 9, null]);
  });

  test("facts of other products are old, but what they opened still counts", () => {
    const row = createRow({ web: [createHeld()] });
    const marks = new Map([...rules.marks, ["web", "w2"]]);

    expect(answer(row, { marks })).toMatchObject({
      missing: ["web"],
      features: {
        allQuotes: { access: "granted" },
        export: { access: "unknown" },
        widgets: { access: "unknown" },
      },
    });
  });
});
