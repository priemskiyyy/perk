---
description: "Testing with Perk: createTestPerk for components, createMockAdapter for runtime behavior, holding reads and switches to test loading, failures and account switches, rechecks with fake timers and a fixed clock, and the adapter conformance suite."
---

# Testing

Perk ships three test tools. None needs a provider account, a device or the network.

| Tool                     | From                        | Use it for                                                    |
| ------------------------ | --------------------------- | ------------------------------------------------------------- |
| `createTestPerk`         | `@priemskiyyy/perk/mock`    | Your components: your own Perk, with who may what in one line |
| `createMockAdapter`      | `@priemskiyyy/perk/mock`    | Loading, failures, switches, and code that takes any Perk     |
| `testEntitlementAdapter` | `@priemskiyyy/perk/testing` | Checking that your own adapter keeps the contract             |

## The mock adapter

`createMockAdapter` returns a scriptable provider and the adapter over it. Its state is plain and mutable, like a provider SDK's.

```ts
import { createMockAdapter } from "@priemskiyyy/perk/mock";

const mock = createMockAdapter({
  entitlements: { premium: "granted" },
  manual: { reads: true },
});
```

| Option         | Meaning                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------ |
| `identity`     | The provider's subject at first, `{ id, key }`. Defaults to a new anonymous subject        |
| `entitlements` | Decisions by provider key. A key the provider does not hold is `denied`                    |
| `limits`       | Amounts by provider key. A key with an amount is granted, unless `entitlements` decides it |
| `recheckAt`    | Recheck hints by provider key                                                              |
| `evidence`     | The evidence every snapshot carries. Defaults to unknown throughout                        |
| `manual`       | `{ reads?, switches? }`: hold reads or switches until the test settles them                |
| `fixed`        | Leave out the identity method, like a request-bound backend                                |

| Member         | Meaning                                                                              |
| -------------- | ------------------------------------------------------------------------------------ |
| `adapter`      | The adapter to pass to `new Perk`                                                    |
| `identity`     | The provider's current subject. Assign it to switch the subject behind Perk's back   |
| `entitlements` | A `Map` of decisions by provider key, to change between reads                        |
| `limits`       | A `Map` of amounts by provider key                                                   |
| `recheckAt`    | A `Map` of recheck hints by provider key                                             |
| `evidence`     | The evidence of the next snapshots                                                   |
| `reads`        | Every read the adapter received: `{ request, settled, resolve, reject }`             |
| `switches`     | Every switch it received: `{ id, signal, settled, resolve, reject }`                 |
| `sessions`     | Every session it opened: `{ keys, disposed, invalidate }`                            |
| `update()`     | Reports a change to every open session, as an SDK's listener would                   |
| `snapshot()`   | The provider's current state as a snapshot, to adjust and pass to a read's `resolve` |

A limit works the same way, and `denied` makes it `0`:

```ts
const mock = createMockAdapter({ limits: { max_widgets: 5 } });
const perk = new Perk({
  adapter: mock.adapter,
  schema: { widgets: limit({ key: "max_widgets" }) },
});

await perk.start();
expect(perk.limit("widgets").get()).toBe(5);

mock.limits.set("max_widgets", "unlimited");
await perk.refresh();
expect(perk.limit("widgets").get()).toBe("unlimited");
```

A read's `resolve()` answers with the provider's state at that moment, or with the snapshot you pass. Every anonymous subject the mock creates gets a key of its own, as real providers give them.

## Components

`createTestPerk` takes the Perk of your app, and puts the mock where your provider is. You say who may what by the names of your schema, and what you do not name is denied. The Perk has the type of yours, so it fits where yours is registered:

```tsx
import { createTestPerk } from "@priemskiyyy/perk/mock";
import type { TestAccess } from "@priemskiyyy/perk/mock";
import { PerkProvider } from "@priemskiyyy/perk-react";
import { act, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Export } from "./Export";
import { perk as app } from "./perk";

const renderExport = async (access: TestAccess<typeof app.schema>) => {
  const { perk, change } = createTestPerk(app, access);

  await perk.start({ identity: "ada" });
  render(
    <PerkProvider perk={perk}>
      <Export />
    </PerkProvider>,
  );

  return { change };
};

test("a subscriber sees the export button", async () => {
  await renderExport({ exports: "granted" });

  expect(screen.getByRole("button", { name: "Export" })).toBeDefined();
});

test("whoever subscribes while the app is open sees it, too", async () => {
  const { change } = await renderExport({ exports: "denied" });

  await act(async () => change({ exports: "granted" }));

  expect(screen.getByRole("button", { name: "Export" })).toBeDefined();
});
```

A limit takes an amount, `{ albums: 3 }`, and both take `"unknown"`. `provider` is the mock itself, to switch its subject or to set when an answer ends. To hold a read or let one fail, build a Perk over `createMockAdapter({ manual })`, as below. Your own Perk is never started, so nothing asks your provider.

Changes that happen after the render update React outside an event, so wrap them in `act` from `@testing-library/react`.

::: tip What stays different
`perk.native` and `perk.snapshot` are the mock's, and so are the records of `useNativeEntitlement`, although their types are your provider's. Test a component that reads those over your real adapter with a fake of the SDK, as the adapter packages' own tests do.
:::

## Loading and failures

Hold reads with `manual: { reads: true }`, then settle them by hand:

```ts
const mock = createMockAdapter({ manual: { reads: true } });
const perk = new Perk({ adapter: mock.adapter, schema });
const started = perk.start();

expect(perk.entitlement("exports").get()).toBe("unknown");
expect(perk.status.get()).toEqual({ state: "loading", operation: "start" });

mock.reads[0]?.reject(new Error("offline"));

await expect(started).rejects.toMatchObject({ code: "READ_FAILED" });
expect(perk.entitlement("exports").get()).toBe("unknown");
expect(perk.status.get()).toMatchObject({ state: "error", evidence: null });
```

A failed first read leaves access `unknown`, never `denied`. Resolve a later read to see the error clear.

## Switching users

Hold switches with `manual: { switches: true }` to see what happens between the request and the provider's answer:

```ts
const mock = createMockAdapter({
  entitlements: { pro_exports: "granted" },
  manual: { switches: true },
});
const perk = new Perk({ adapter: mock.adapter, schema });

await perk.start();

const switched = perk.identity("user_b");

expect(perk.entitlement("exports").get()).toBe("unknown");
expect(mock.switches.map((change) => change.id)).toEqual(["user_b"]);

mock.switches[0]?.resolve();
await switched;

expect(mock.identity).toEqual({ id: "user_b", key: "user_b" });
```

Reject a switch to test `IDENTITY_FAILED`, or request another switch before resolving the first to test supersession.

## A subject switched outside Perk

Assign the mock's `identity` and report a change, as an SDK would after a sign-in Perk did not ask for:

```ts
mock.identity = { id: "intruder", key: "intruder" };
mock.update();

await expect.poll(() => perk.status.get().state).toBe("error");
expect(perk.entitlement("exports").get()).toBe("unknown");
```

The status error's code is `IDENTITY_MISMATCH`.

## Rechecks and the clock

Rechecks are timers, so test them with fake timers, and pass a fixed `now` so the delay is exact:

```ts
import { afterEach, beforeEach, expect, test, vi } from "vitest";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test("an expiry reads again 5 seconds later", async () => {
  const mock = createMockAdapter({
    entitlements: { pro_exports: "granted" },
    recheckAt: { pro_exports: 61_000 },
  });

  const perk = new Perk({ adapter: mock.adapter, schema, now: () => 1_000 });

  await perk.start();
  mock.entitlements.set("pro_exports", "denied");
  await vi.advanceTimersByTimeAsync(65_000);

  expect(mock.reads).toHaveLength(2);
  expect(perk.entitlement("exports").get()).toBe("denied");
  perk.dispose();
});
```

The access changed because the provider's next answer changed it. A recheck alone never revokes anything.

## Cleaning up

Dispose every Perk a test creates, in the test or in `afterEach`. `dispose()` is synchronous, cancels the recheck timer and releases the session.

## Your own adapter

Run the conformance suite over a fake of your SDK, at the top level of `src/conformance.test.ts`:

```ts
import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

testEntitlementAdapter({
  name: "backend",
  identity: "fixed",
  create: () => {
    const fake = fakeApi();

    return {
      adapter: backend({ api: fake.api }),
      keys: ["premium"],
      provider: {
        update: fake.emitChange,
        listeners: () => fake.listeners.size,
      },
    };
  },
});
```

`identity` is `managed` when the adapter switches subjects and `fixed` when the subject is set outside it. Leave `provider` out when the provider reports no changes; the two change-event checks are then skipped, and reported as skipped. The suite needs Vitest 4 or 5. [Writing an adapter](writing-an-adapter.md) says what it checks and what it cannot.
