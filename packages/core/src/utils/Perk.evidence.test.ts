import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import { Perk } from "src/utils/Perk";
import {
  createPerk,
  flushMicrotasks,
  getEvidence,
  readAt,
  schema,
} from "src/utils/Perk.fixture";

const NOW = Date.UTC(2026, 8, 24, 12);
const MINUTE = 60_000;
/** Perk reads this long after a recheckAt, because providers book renewals around it. */
const PAUSE = 5_000;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

test("observedAt is when Perk accepted the snapshot, and only an accepted snapshot moves it", async () => {
  const { mock, perk } = createPerk({ manual: { reads: true } });

  const started = perk.start();

  vi.setSystemTime(NOW + 5);
  readAt(mock, 0).resolve();
  await started;
  expect(getEvidence(perk.status.get())?.observedAt).toBe(NOW + 5);

  vi.setSystemTime(NOW + 10);

  const failed = perk.refresh();

  readAt(mock, 1).reject(new Error("offline"));
  await expect(failed).rejects.toThrow();
  expect(getEvidence(perk.status.get())?.observedAt).toBe(NOW + 5);
});

test("the clock passed as now stamps observedAt and times the recheck", async () => {
  const CLOCK = 1_000;

  const { mock, perk } = createPerk(
    { recheckAt: { premium: CLOCK + MINUTE } },
    { now: () => CLOCK },
  );

  await perk.start();
  expect(getEvidence(perk.status.get())?.observedAt).toBe(CLOCK);

  vi.advanceTimersByTime(MINUTE + PAUSE - 1);
  expect(mock.reads).toHaveLength(1);

  vi.advanceTimersByTime(1);
  expect(mock.reads).toHaveLength(2);
});

test("the adapter opens with the same clock, for the times it stamps itself", async () => {
  const now = () => 1_000;
  const mock = createMockAdapter();
  const open = vi.fn(mock.adapter.open);
  const perk = new Perk({ adapter: { name: "clocked", open }, schema, now });

  await perk.start();
  expect(open).toHaveBeenCalledWith(expect.objectContaining({ now }));
});

test("the adapter's evidence is published as it proved it, and a refresh upgrades none of it", async () => {
  const { perk } = createPerk({
    entitlements: { premium: "granted" },
    evidence: {
      source: "unknown",
      issuedAt: NOW - MINUTE,
      revalidatedAt: null,
      integrity: "failed",
    },
  });

  await perk.start();
  await perk.refresh();

  expect(getEvidence(perk.status.get())).toEqual({
    source: "unknown",
    issuedAt: NOW - MINUTE,
    revalidatedAt: null,
    integrity: "failed",
    observedAt: NOW,
  });
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("a switch clears the evidence with the snapshot it described", async () => {
  const { mock, perk } = createPerk({ manual: { switches: true } });

  await perk.start();

  const switched = perk.identity("user_b");

  expect(getEvidence(perk.status.get())).toBeNull();
  mock.switches[0]?.resolve();
  await switched;
});

test("a future recheckAt reads once, a moment after that time; a past one schedules nothing", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    recheckAt: { premium: NOW + MINUTE, pro_exports: NOW - MINUTE },
  });

  await perk.start();
  expect(vi.getTimerCount()).toBe(1);

  vi.advanceTimersByTime(MINUTE + PAUSE - 1);
  expect(mock.reads).toHaveLength(1);

  mock.recheckAt.set("premium", null);
  vi.advanceTimersByTime(1);
  expect(mock.reads).toHaveLength(2);
  expect(mock.reads[1]?.request.mode).toBe("normal");

  await flushMicrotasks();
  expect(vi.getTimerCount()).toBe(0);
});

const expire = async (
  mock: ReturnType<typeof createPerk>["mock"],
  recheckAt: number | null = null,
) => {
  mock.entitlements.set("premium", "denied");
  mock.recheckAt.set("premium", recheckAt);
  vi.advanceTimersByTime(MINUTE + PAUSE);
  await flushMicrotasks();
};

test("a renewal the provider books after the expiry is heard without another event", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    recheckAt: { premium: NOW + MINUTE },
  });

  await perk.start();
  await expire(mock);
  expect(perk.entitlement("premium").get()).toBe("denied");

  mock.entitlements.set("premium", "granted");
  mock.recheckAt.set("premium", NOW + 60 * MINUTE);
  vi.advanceTimersByTime(PAUSE);
  await flushMicrotasks();

  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(mock.reads).toHaveLength(3);
  expect(perk.diagnostics.get().recheckAt).toBe(NOW + 60 * MINUTE + PAUSE);
});

test("reads after an expiry get rarer and end after an hour", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    recheckAt: { premium: NOW + MINUTE },
  });

  await perk.start();
  await expire(mock);

  const seconds: number[] = [];

  while (vi.getTimerCount() > 0) {
    vi.advanceTimersToNextTimer();
    seconds.push((Date.now() - NOW - MINUTE) / 1_000);
    await flushMicrotasks();
  }

  expect(seconds).toEqual([10, 20, 40, 80, 160, 320, 640, 1280, 2560]);
  expect(perk.diagnostics.get().recheckAt).toBeNull();
});

test("a provider that keeps the passed time is asked again, and not for ever", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    recheckAt: { premium: NOW + MINUTE },
  });

  await perk.start();
  vi.advanceTimersByTime(MINUTE + PAUSE);
  await flushMicrotasks();
  expect(vi.getTimerCount()).toBe(1);

  vi.advanceTimersByTime(24 * 60 * MINUTE);
  await flushMicrotasks();
  expect(vi.getTimerCount()).toBe(0);
  expect(mock.reads.length).toBeLessThan(5);
});

test("an answer right after the expiry is asked again after the whole pause", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    recheckAt: { premium: NOW + MINUTE },
  });

  await perk.start();
  vi.advanceTimersByTime(MINUTE + 1_000);
  mock.entitlements.set("premium", "denied");
  mock.recheckAt.set("premium", null);
  await perk.refresh();

  expect(perk.diagnostics.get().recheckAt).toBe(NOW + MINUTE + 1_000 + PAUSE);
});

test("an entitlement that ends before its time is not asked about again", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    recheckAt: { premium: NOW + MINUTE },
  });

  await perk.start();
  mock.entitlements.set("premium", "denied");
  mock.recheckAt.set("premium", null);
  await perk.refresh();

  expect(vi.getTimerCount()).toBe(0);
});

test("a lifetime entitlement that replaces an expired one ends the reads", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    recheckAt: { premium: NOW + MINUTE },
  });

  await perk.start();
  await expire(mock);
  mock.entitlements.set("premium", "granted");
  vi.advanceTimersByTime(PAUSE);
  await flushMicrotasks();

  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(vi.getTimerCount()).toBe(0);
});

test("the earlier of a late renewal and another entitlement's time is read first", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted", pro_exports: "granted" },
    recheckAt: { premium: NOW + MINUTE, pro_exports: NOW + MINUTE + 12_000 },
  });

  await perk.start();
  await expire(mock);
  expect(perk.diagnostics.get().recheckAt).toBe(NOW + MINUTE + 2 * PAUSE);

  vi.advanceTimersByTime(PAUSE);
  await flushMicrotasks();
  expect(perk.diagnostics.get().recheckAt).toBe(NOW + MINUTE + 12_000 + PAUSE);
});

test("a recheckAt that is not a real time schedules nothing", async () => {
  const { perk } = createPerk({
    recheckAt: { premium: Number.NaN, pro_exports: Number.POSITIVE_INFINITY },
  });

  await perk.start();
  expect(vi.getTimerCount()).toBe(0);
});

test("a recheck reads again and never changes access by itself", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    recheckAt: { premium: NOW + MINUTE },
  });

  await perk.start();
  mock.recheckAt.set("premium", NOW + 2 * MINUTE);
  vi.advanceTimersByTime(MINUTE + PAUSE);
  await flushMicrotasks();

  expect(mock.reads).toHaveLength(2);
  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(vi.getTimerCount()).toBe(1);
});

test("every accepted snapshot reschedules the one timer, earlier or later", async () => {
  const { mock, perk } = createPerk({
    recheckAt: { premium: NOW + 10 * MINUTE },
  });

  await perk.start();
  mock.recheckAt.set("premium", NOW + MINUTE);
  await perk.refresh();
  expect(vi.getTimerCount()).toBe(1);

  vi.advanceTimersByTime(MINUTE + PAUSE);
  expect(mock.reads).toHaveLength(3);
  await flushMicrotasks();

  mock.recheckAt.set("premium", NOW + 30 * MINUTE);
  await perk.refresh();
  expect(vi.getTimerCount()).toBe(1);

  vi.advanceTimersByTime(20 * MINUTE);
  expect(mock.reads).toHaveLength(4);

  vi.advanceTimersByTime(9 * MINUTE);
  expect(mock.reads).toHaveLength(5);
});

test("a failed switch leaves no recheck of the previous subject behind", async () => {
  const SOON = 5_000;

  const { mock, perk } = createPerk({
    manual: { switches: true },
    recheckAt: { premium: NOW + SOON },
  });

  await perk.start();

  const switched = perk.identity("user_b");

  mock.switches[0]?.reject(new Error("logIn failed"));
  await expect(switched).rejects.toMatchObject({ code: "IDENTITY_FAILED" });

  vi.advanceTimersByTime(SOON);
  await flushMicrotasks();
  expect(mock.reads).toHaveLength(1);
  expect(perk.status.get()).toMatchObject({
    state: "error",
    error: { code: "IDENTITY_FAILED" },
  });
});

test("dispose cancels the recheck", async () => {
  const { perk } = createPerk({ recheckAt: { premium: NOW + MINUTE } });

  await perk.start();
  expect(vi.getTimerCount()).toBe(1);
  perk.dispose();
  expect(vi.getTimerCount()).toBe(0);
});

test("the earliest of several times is the one that is read again, and diagnostics show each", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted", pro_exports: "granted" },
    recheckAt: { premium: NOW + 9_000, pro_exports: NOW + 4_000 },
  });

  await perk.start();
  expect(perk.diagnostics.get().recheckAt).toBe(NOW + 4_000 + PAUSE);
  await vi.advanceTimersByTimeAsync(3_999 + PAUSE);
  expect(mock.reads).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(mock.reads).toHaveLength(2);
});

test("another subject behind Perk's back leaves no recheck of the one before", async () => {
  const { mock, perk } = createPerk({
    identity: { id: "a", key: "a" },
    recheckAt: { premium: NOW + 4_000 },
  });

  await perk.start();
  mock.identity = { id: "b", key: "b" };
  await expect(perk.refresh()).rejects.toMatchObject({
    code: "IDENTITY_MISMATCH",
  });
  expect(vi.getTimerCount()).toBe(0);
});
