import { expect, test } from "vitest";

import {
  createPerk,
  flushMicrotasks,
  getEvidence,
  readAt,
} from "src/utils/Perk.fixture";

const startManually = async (
  options: Parameters<typeof createPerk>[0] = {},
) => {
  const created = createPerk({
    entitlements: { premium: "granted" },
    manual: { reads: true },
    ...options,
  });

  const started = created.perk.start();

  readAt(created.mock, 0).resolve();
  await started;

  return created;
};

test("refresh before start rejects with NOT_STARTED, and after dispose with DISPOSED", async () => {
  const { perk } = createPerk();

  await expect(perk.refresh()).rejects.toMatchObject({ code: "NOT_STARTED" });
  perk.dispose();
  await expect(perk.refresh()).rejects.toMatchObject({ code: "DISPOSED" });
});

test("refresh asks the adapter for its strongest read", async () => {
  const { mock, perk } = await startManually();

  const refreshed = perk.refresh();

  expect(readAt(mock, 1).request.mode).toBe("refresh");
  readAt(mock, 1).resolve();
  await refreshed;
});

test("concurrent refreshes, from the root and from handles, share one provider read", async () => {
  const { mock, perk } = await startManually();

  const refreshes = [
    perk.refresh(),
    perk.refresh(),
    perk.entitlement("premium").refresh(),
    perk.entitlement("exports").refresh(),
  ];

  expect(mock.reads).toHaveLength(2);
  readAt(mock, 1).resolve();
  await Promise.all(refreshes);
  expect(mock.reads).toHaveLength(2);
});

test("a refresh during a weaker read is not satisfied by it: one stronger read follows", async () => {
  const { mock, perk } = await startManually();

  mock.update();

  const refreshed = perk.refresh();
  const second = perk.refresh();

  expect(mock.reads.map((read) => read.request.mode)).toEqual([
    "normal",
    "normal",
  ]);

  let settled = false;

  refreshed.then(() => {
    settled = true;
  });
  readAt(mock, 1).resolve();
  await flushMicrotasks();
  expect(settled).toBe(false);
  expect(readAt(mock, 2).request.mode).toBe("refresh");

  readAt(mock, 2).resolve();
  await Promise.all([refreshed, second]);
  expect(mock.reads).toHaveLength(3);
});

test("changes reported during a read coalesce into exactly one follow-up read", async () => {
  const { mock, perk } = await startManually();

  const refreshed = perk.refresh();

  mock.update();
  mock.update();
  mock.update();
  readAt(mock, 1).resolve();
  await refreshed;
  await flushMicrotasks();

  expect(mock.reads.map((read) => read.request.mode)).toEqual([
    "normal",
    "refresh",
    "normal",
  ]);
  readAt(mock, 2).resolve();
  await flushMicrotasks();
  expect(mock.reads).toHaveLength(3);
});

test("a change reported during a read is read after it, because the read may predate the change", async () => {
  const { mock, perk } = await startManually();

  const refreshed = perk.refresh();

  mock.entitlements.set("premium", "denied");
  mock.update();
  readAt(mock, 1).resolve({
    ...mock.snapshot(),
    entitlement: () => ({ access: "granted", native: null, recheckAt: null }),
  });
  await refreshed;
  expect(perk.entitlement("premium").get()).toBe("granted");

  readAt(mock, 2).resolve();
  await flushMicrotasks();
  expect(perk.entitlement("premium").get()).toBe("denied");
});

test("while a read is in flight, access keeps its value and the status says refreshing", async () => {
  const { mock, perk } = await startManually();

  const refreshed = perk.refresh();

  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.status.get()).toMatchObject({ state: "ready", refreshing: true });

  readAt(mock, 1).resolve();
  await refreshed;
  expect(perk.status.get()).toMatchObject({
    state: "ready",
    refreshing: false,
  });
});

test("a failed refresh keeps the subject's access and evidence, and rejects with the provider's error", async () => {
  const { mock, perk } = await startManually();

  const before = perk.status.get();
  const failure = new Error("network down");
  const refreshed = perk.refresh();

  readAt(mock, 1).reject(failure);
  await expect(refreshed).rejects.toMatchObject({
    code: "READ_FAILED",
    cause: failure,
  });

  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.status.get()).toMatchObject({ state: "error" });
  expect(getEvidence(before)).not.toBeNull();
  expect(getEvidence(perk.status.get())).toBe(getEvidence(before));
});

test("a failed read with no accepted snapshot leaves access unknown, and loading says refresh on retry", async () => {
  const { mock, perk } = createPerk({ manual: { reads: true } });

  const started = perk.start();

  readAt(mock, 0).reject(new Error("offline"));
  await expect(started).rejects.toMatchObject({ code: "READ_FAILED" });

  const refreshed = perk.refresh();

  expect(perk.status.get()).toEqual({ state: "loading", operation: "refresh" });
  readAt(mock, 1).reject(new Error("still offline"));
  await expect(refreshed).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.entitlement("premium").get()).toBe("unknown");
  expect(perk.status.get()).toMatchObject({ state: "error", evidence: null });
});

test("the next successful read clears the error", async () => {
  const { mock, perk } = await startManually();

  const failed = perk.refresh();

  readAt(mock, 1).reject(new Error("network down"));
  await expect(failed).rejects.toThrow();

  const refreshed = perk.refresh();

  readAt(mock, 2).resolve();
  await refreshed;
  expect(perk.status.get()).toMatchObject({
    state: "ready",
    refreshing: false,
  });
});

test("a refresh asked after a change reported during a refresh waits for the read that follows the change", async () => {
  const { mock, perk } = createPerk({ manual: { reads: true } });

  const started = perk.start();

  readAt(mock, 0).resolve();
  await started;

  const first = perk.refresh();
  const beforePurchase = mock.snapshot();

  mock.entitlements.set("premium", "granted");
  mock.update();

  let settled = false;

  const second = perk.refresh().then(() => {
    settled = true;
  });

  readAt(mock, 1).resolve(beforePurchase);
  await first;
  await flushMicrotasks();
  expect(settled).toBe(false);
  expect(readAt(mock, 2).request.mode).toBe("refresh");
  readAt(mock, 2).resolve();
  await second;
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("a change reported during a read that fails is still read after it", async () => {
  const { mock, perk } = createPerk({ manual: { reads: true } });
  const started = perk.start();

  mock.entitlements.set("premium", "granted");
  mock.update();
  readAt(mock, 0).reject(new Error("offline"));
  await expect(started).rejects.toMatchObject({ code: "READ_FAILED" });
  readAt(mock, 1).resolve();
  await flushMicrotasks();
  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.status.get()).toMatchObject({ state: "ready" });
});

test("an answer publishes its evidence even while the next read is already on its way", async () => {
  const { mock, perk } = createPerk({ manual: { reads: true } });
  const started = perk.start();

  readAt(mock, 0).resolve();
  await started;
  mock.update();
  mock.update();
  mock.evidence = { ...mock.evidence, source: "network" };
  readAt(mock, 1).resolve();
  await flushMicrotasks();
  expect(mock.reads).toHaveLength(3);
  expect(perk.status.get()).toMatchObject({
    state: "ready",
    refreshing: true,
    evidence: { source: "network" },
  });
});
