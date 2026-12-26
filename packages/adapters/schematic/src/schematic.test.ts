import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { CheckFlagReturnFromJSON, Schematic } from "@schematichq/schematic-js";
import { afterEach, expect, test, vi } from "vitest";

import {
  API_KEY,
  createBody,
  createCheck,
  fakeSchematicApi,
} from "src/fakeSchematicApi.fixture";
import type { FakeCheck } from "src/fakeSchematicApi.fixture";
import { schematic } from "src/schematic";
import type { SchematicAdapterOptions } from "src/types/SchematicAdapterOptions";

const signal = new AbortController().signal;
const reset = "2027-01-01T00:00:00Z";
const MINUTE = 60_000;
const now = 1_800_000_000_000;

const context = (id: string | null) => ({
  company: { id: "team" },
  user: { id: id ?? "visitor" },
});

const open = (
  { fetch }: ReturnType<typeof fakeSchematicApi>,
  {
    invalidate = () => {},
    ...options
  }: Partial<SchematicAdapterOptions> & { invalidate?: () => void } = {},
) =>
  schematic({ apiKey: API_KEY, context, fetch, ...options }).open({
    keys: ["premium", "exports"],
    invalidate,
    now: () => now,
  });

const readOne = async (check: Partial<FakeCheck>) => {
  const api = fakeSchematicApi({ visitor: [createCheck("premium", check)] });
  const snapshot = await open(api).read({ mode: "normal", signal });

  return snapshot.entitlement("premium");
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("creating the adapter asks for nothing", () => {
  const api = fakeSchematicApi();

  schematic({ apiKey: API_KEY, context, fetch: api.fetch, watch: api.watch });

  expect(api.requests).toEqual([]);
  expect(api.listeners.size).toBe(0);
});

test("without a key there is nothing to ask with", () => {
  expect(() => schematic({ apiKey: "", context })).toThrow(
    "Schematic needs a nonempty apiKey.",
  );
});

test("Schematic decides, and what it did not say is unknown", async () => {
  expect(await readOne({ value: true })).toMatchObject({
    access: "granted",
    native: { reason: "Matched a rule" },
  });
  expect(await readOne({ value: false })).toMatchObject({ access: "denied" });

  const snapshot = await open(fakeSchematicApi()).read({
    mode: "normal",
    signal,
  });

  for (const key of ["premium", "constructor", "__proto__"]) {
    expect(snapshot.entitlement(key)).toEqual({
      access: "unknown",
      native: null,
      recheckAt: null,
    });
  }
});

test.each([true, false])(
  "a flag that is not there and an error say nothing, also with %s",
  async (value) => {
    const { flag_id, ...unnamed } = createCheck("premium", { value });
    const api = fakeSchematicApi({ visitor: [unnamed] });
    const snapshot = await open(api).read({ mode: "normal", signal });

    expect(flag_id).toBe("flag_premium");
    expect(snapshot.entitlement("premium")).toMatchObject({
      access: "unknown",
      native: unnamed,
    });

    for (const nothing of [{ flag_id: null }, { error: "It is down." }]) {
      expect(await readOne({ value, ...nothing })).toMatchObject({
        access: "unknown",
        native: { flag: "premium", value },
      });
    }

    expect(await readOne({ value, error: null })).toMatchObject({
      access: value ? "granted" : "denied",
    });
  },
);

test("a limit is the allocation, 0 once it is used up, and unknown without one", async () => {
  const api = fakeSchematicApi({
    ada: [
      createCheck("exports", { feature_allocation: 10, feature_usage: 4 }),
      createCheck("seats", { value: false, feature_allocation: 3 }),
      createCheck("quotes", {
        feature_allocation: 10,
        entitlement: { value_type: "numeric", allocation: 50 },
      }),
      createCheck("letters", {
        entitlement: { value_type: "unlimited", allocation: null },
      }),
      createCheck("premium", { entitlement: { value_type: "boolean" } }),
    ],
  });

  const perk = new Perk({
    adapter: schematic({ apiKey: API_KEY, context, fetch: api.fetch }),
    schema: {
      exports: limit(),
      seats: limit(),
      quotes: limit(),
      letters: limit(),
      others: limit({ key: "premium" }),
      premium: entitlement(),
    },
  });

  await perk.start({ identity: "ada" });

  expect(perk.limit("exports").get()).toBe(10);
  expect(perk.limit("exports").native.get()).toMatchObject({
    feature_usage: 4,
  });
  expect(perk.limit("seats").get()).toBe(0);
  expect(perk.limit("quotes").get()).toBe(50);
  expect(perk.limit("letters").get()).toBe("unlimited");
  expect(perk.limit("others").get()).toBe("unknown");
  expect(perk.entitlement("premium").get()).toBe("granted");
  perk.dispose();
});

test("Perk reads again a minute after the usage starts from zero", async () => {
  const later = "2027-02-01T00:00:00Z";

  expect(await readOne({ feature_usage_reset_at: reset })).toMatchObject({
    recheckAt: Date.parse(reset) + MINUTE,
  });
  expect(
    await readOne({
      feature_usage_reset_at: reset,
      entitlement: { metric_reset_at: later },
    }),
  ).toMatchObject({ recheckAt: Date.parse(later) + MINUTE });
  expect(await readOne({})).toMatchObject({ recheckAt: null });
  expect(await readOne({ feature_usage_reset_at: "soon" })).toMatchObject({
    recheckAt: null,
  });
});

test("a switch asks for whom you name, and a read that comes first is a visitor's", async () => {
  const api = fakeSchematicApi({ ada: [createCheck("premium")] });
  const session = open(api);
  const visitor = await session.read({ mode: "normal", signal });

  await session.identity?.("ada", { signal });

  const ada = await session.read({ mode: "normal", signal });

  expect(visitor.identity.id).toBeNull();
  expect(visitor.entitlement("premium").access).toBe("unknown");
  expect(ada.identity.id).toBe("ada");
  expect(ada.entitlement("premium").access).toBe("granted");
  expect(api.requests.map(({ body }): unknown => JSON.parse(body))).toEqual([
    context(null),
    context("ada"),
  ]);
});

test("an answer belongs to whoever was asked for, also when it comes after a switch", async () => {
  const api = fakeSchematicApi({
    ada: [createCheck("premium")],
    eva: [createCheck("premium", { value: false })],
  });

  const session = open(api);

  await session.identity?.("ada", { signal });

  const reading = session.read({ mode: "normal", signal });

  await session.identity?.("eva", { signal });

  const ada = await reading;
  const eva = await session.read({ mode: "normal", signal });

  expect([ada.identity.id, ada.entitlement("premium").access]).toEqual([
    "ada",
    "granted",
  ]);
  expect([eva.identity.id, eva.entitlement("premium").access]).toEqual([
    "eva",
    "denied",
  ]);
});

test("a switch that was given up changes nothing", async () => {
  const session = open(fakeSchematicApi());

  await session.identity?.("ada", { signal: AbortSignal.abort() });

  const { identity } = await session.read({ mode: "normal", signal });

  expect(identity.id).toBeNull();
});

test("somebody in another company is another subject, and Perk holds nothing for them", async () => {
  const state = { company: "one" };
  const api = fakeSchematicApi({ ada: [createCheck("premium")] });

  const perk = new Perk({
    adapter: schematic({
      apiKey: API_KEY,
      context: (id) => ({
        company: { id: state.company },
        user: { id: id ?? "visitor" },
      }),
      fetch: api.fetch,
    }),
    schema: { premium: entitlement() },
  });

  await perk.start({ identity: "ada" });
  expect(perk.entitlement("premium").get()).toBe("granted");

  state.company = "two";
  await expect(perk.refresh()).rejects.toMatchObject({
    code: "IDENTITY_MISMATCH",
  });
  expect(perk.entitlement("premium").get()).toBe("unknown");
  perk.dispose();
});

test("an environment that wants signed contexts gets a signature for each", async () => {
  const api = fakeSchematicApi();

  const session = open(api, {
    getContextSignature: async (signed) => `signature of ${signed.user?.id}`,
  });

  await session.read({ mode: "normal", signal });
  await session.identity?.("ada", { signal });
  await session.read({ mode: "normal", signal });

  expect(
    api.requests.map(({ headers }) => headers.get("x-schematic-context-sig")),
  ).toEqual(["signature of visitor", "signature of ada"]);

  await open(api).read({ mode: "normal", signal });
  expect(api.requests.at(-1)?.headers.has("x-schematic-context-sig")).toBe(
    false,
  );
});

test("a signature that does not come is no answer, and nobody is asked for without it", async () => {
  const api = fakeSchematicApi();

  const session = open(api, {
    getContextSignature: async () => {
      throw new Error("401");
    },
  });

  await expect(session.read({ mode: "normal", signal })).rejects.toThrow("401");
  expect(api.requests).toEqual([]);
});

test.each([
  ["a refusal", () => new Response(null, { status: 401 }), "status 401"],
  [
    "a refusal with a body",
    () => Response.json(createBody([createCheck("premium")]), { status: 403 }),
    "status 403",
  ],
  ["an outage", () => new Response("<html>", { status: 503 }), "status 503"],
  ["a page", () => new Response("<html>"), "not JSON"],
  ["nothing", () => Response.json(null), "malformed"],
  ["no list", () => Response.json({ data: { flags: null } }), "malformed"],
  [
    "a flag without a decision",
    () => Response.json(createBody([createCheck("premium"), { flag: "sso" }])),
    "malformed",
  ],
  [
    "a decision about no flag",
    () => Response.json(createBody([createCheck("premium"), { value: true }])),
    "malformed",
  ],
  [
    "an amount that is no number",
    () =>
      Response.json(
        createBody([{ ...createCheck("premium"), feature_allocation: "10" }]),
      ),
    "malformed",
  ],
  [
    "an amount inside that is no number",
    () =>
      Response.json(
        createBody([
          { ...createCheck("premium"), entitlement: { allocation: "10" } },
        ]),
      ),
    "malformed",
  ],
])("%s fails the read", async (_, answer, message) => {
  const api = fakeSchematicApi({ visitor: [createCheck("premium")] });

  api.state.answer = answer;

  await expect(open(api).read({ mode: "normal", signal })).rejects.toThrow(
    message,
  );
  await expect(
    open(api).read({ mode: "normal", signal }),
  ).rejects.toMatchObject({ code: "READ_FAILED" });
});

test("a read that was given up is not waited for", async () => {
  const api = fakeSchematicApi();
  const { read } = open(api);

  await expect(
    read({ mode: "normal", signal: AbortSignal.abort() }),
  ).rejects.toMatchObject({ name: "AbortError" });
});

test("what you watch asks for a read while Perk is started", () => {
  const api = fakeSchematicApi();
  const invalidate = vi.fn();
  const session = open(api, { watch: api.watch, invalidate });

  api.push();
  expect(invalidate).toHaveBeenCalledTimes(1);

  session.dispose();
  api.push();
  expect(invalidate).toHaveBeenCalledTimes(1);
  expect(api.listeners.size).toBe(0);
});

test("every answer comes from the network, in this moment", async () => {
  const { evidence } = await open(fakeSchematicApi()).read({
    mode: "normal",
    signal,
  });

  expect(evidence).toEqual({
    source: "network",
    issuedAt: null,
    revalidatedAt: now,
    integrity: "unknown",
  });
});

test("it asks as their own SDK asks", async () => {
  const api = fakeSchematicApi();

  vi.stubGlobal("fetch", api.fetch);
  await new Schematic(API_KEY).checkFlags(context("ada"));
  vi.unstubAllGlobals();

  const session = open(api);

  await session.identity?.("ada", { signal });
  await session.read({ mode: "normal", signal });

  const [theirs, ours] = api.requests.map(({ url, body, headers }) => ({
    url,
    body: JSON.parse(body) satisfies unknown,
    key: headers.get("x-schematic-api-key"),
    type: headers.get("content-type"),
  }));

  expect(ours).toEqual(theirs);
});

test.each([
  createCheck("premium", { feature_allocation: 10, feature_usage: 4 }),
  createCheck("premium", {
    feature_allocation: 10,
    feature_usage_reset_at: reset,
    entitlement: {
      value_type: "numeric",
      allocation: 50,
      metric_reset_at: "2027-02-01T00:00:00Z",
    },
  }),
  createCheck("premium", {
    feature_allocation: 10,
    entitlement: { value_type: "numeric", allocation: null },
  }),
  createCheck("premium", { flag_id: null, error: "It is down." }),
  createCheck("premium", { value: false, flag_id: "flag_1", error: null }),
])("it reads %o as their own SDK reads it", async (check) => {
  const theirs = CheckFlagReturnFromJSON(check);
  const { access, limit: amount, recheckAt } = await readOne(check);
  const isAnswer = theirs.flagId !== undefined && theirs.error === undefined;

  expect(access === "granted").toBe(isAnswer && theirs.value);
  expect(access === "unknown").toBe(!isAnswer);
  expect(amount ?? undefined).toBe(
    isAnswer ? theirs.featureAllocation : undefined,
  );
  expect(recheckAt).toBe(
    theirs.featureUsageResetAt === undefined
      ? null
      : theirs.featureUsageResetAt.getTime() + MINUTE,
  );
});
