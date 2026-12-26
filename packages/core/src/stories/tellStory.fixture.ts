import { vi } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import { createRandom } from "src/stories/createRandom.fixture";
import { createWatchedAdapter } from "src/stories/createWatchedAdapter.fixture";
import type { EntitlementAccess } from "src/types/EntitlementAccess";
import { entitlement } from "src/utils/entitlement";
import { Perk } from "src/utils/Perk";

const TIMEOUT = 1_000;
const STEPS = 60;
const SUBJECTS: readonly (string | null)[] = ["ada", "bob", null];

export const tellStory = async (seed: number): Promise<string | null> => {
  const random = createRandom(seed);

  const pick = <TItem>(items: readonly TItem[]): TItem | undefined =>
    items[Math.floor(random() * items.length)];

  const pickSubject = () => pick(SUBJECTS) ?? null;

  const mock = createMockAdapter({
    identity: { id: "ada", key: "ada" },
    manual: { reads: true, switches: true },
  });

  const watched = createWatchedAdapter(mock, { timeout: TIMEOUT });

  const perk = new Perk({
    adapter: watched.adapter,
    schema: { premium: entitlement() },
    timeout: TIMEOUT,
  });

  const premium = perk.entitlement("premium");
  const truth = new Map<string | null, EntitlementAccess>();
  const seen = { access: premium.get(), status: perk.status.get() };
  const waiting = new Map<number, string>();
  const steps: string[] = [];

  let wanted: string | null | undefined;

  premium.subscribe(() => {
    seen.access = premium.get();
  });
  perk.status.subscribe(() => {
    seen.status = perk.status.get();
  });

  const getTruth = () => truth.get(mock.identity.id) ?? "denied";

  const tellTruth = () => {
    mock.entitlements.set("premium", getTruth());
  };

  const ask = (name: string, promise: Promise<void>) => {
    const number = steps.length;
    const handleSettled = () => waiting.delete(number);

    waiting.set(number, name);
    promise.then(handleSettled, handleSettled);
  };

  const switchTo = (id: string | null) => {
    wanted = id;
    ask(`identity(${id})`, perk.identity(id));
  };

  const answer = (isFine: boolean) => {
    const read = pick(mock.reads.filter(({ settled }) => !settled));

    if (isFine) {
      read?.resolve();

      return;
    }

    read?.reject(new Error("The provider is away."));
  };

  const settleSwitch = (isFine: boolean) => {
    const change = mock.switches.find(({ settled }) => !settled);

    if (isFine) {
      change?.resolve();
      tellTruth();

      return;
    }

    change?.reject(new Error("The provider is away."));
  };

  const changeTruth = () => {
    truth.set(
      mock.identity.id,
      getTruth() === "granted" ? "denied" : "granted",
    );
    tellTruth();
    mock.update();
  };

  const switchBehindPerk = () => {
    const id = pickSubject();

    mock.identity = { id, key: id ?? "nobody" };
    tellTruth();
    mock.update();
  };

  const sleep = () =>
    vi.advanceTimersByTimeAsync(Math.ceil(random() * TIMEOUT * 0.7));

  const REPLIES: readonly (() => void)[] = [
    () => switchTo(pickSubject()),
    () => ask("refresh()", perk.refresh()),
    () => ask("start()", perk.start()),
    mock.update,
  ];

  const listenOnce = () => {
    const reply = pick(REPLIES);

    watched.handleAbort = () => {
      watched.handleAbort = () => {};

      reply?.();
    };
  };

  const ACTIONS: readonly [string, () => unknown][] = [
    ["identity", () => switchTo(pickSubject())],
    ["identity", () => switchTo(pickSubject())],
    ["refresh", () => ask("refresh()", perk.refresh())],
    ["refresh", () => ask("refresh()", perk.refresh())],
    ["start", () => ask("start()", perk.start())],
    ["a read answers", () => answer(true)],
    ["a read answers", () => answer(true)],
    ["a read answers", () => answer(true)],
    ["a read fails", () => answer(false)],
    ["a switch is done", () => settleSwitch(true)],
    ["a switch is done", () => settleSwitch(true)],
    ["a switch fails", () => settleSwitch(false)],
    ["the provider changes", changeTruth],
    ["the subject changes behind Perk", switchBehindPerk],
    ["the next abort is replied to", listenOnce],
    ["time passes", sleep],
    ["time passes", sleep],
  ];

  const findWrong = () => {
    const access = premium.get();
    const status = perk.status.get();
    const snapshot = perk.snapshot.get();

    if (watched.overlaps.length > 0) {
      return watched.overlaps.join(", ");
    }

    if (perk.native.get() !== watched.native) {
      return "the native object is an old one";
    }

    if (access !== seen.access || status !== seen.status) {
      return "a listener was not told";
    }

    if (snapshot === null) {
      return access === "unknown" ? null : "access without a snapshot";
    }

    if (access !== snapshot.entitlements["premium"]) {
      return "access is not what the snapshot says";
    }

    if (wanted !== undefined && snapshot.identity.id !== wanted) {
      return `the access of ${snapshot.identity.id} is shown to ${wanted}`;
    }

    return null;
  };

  const findHanging = () => {
    const { state } = perk.status.get();

    if (waiting.size > 0) {
      return `never settled: ${[...waiting.values()].join(", ")}`;
    }

    return state === "loading" ? "loading for ever" : null;
  };

  const answerAll = async () => {
    for (let round = 0; round < 10; round += 1) {
      settleSwitch(true);
      await vi.advanceTimersByTimeAsync(0);
      answer(true);
      await vi.advanceTimersByTimeAsync(0);
    }
  };

  const findWrongWhenAllAnswer = async () => {
    await vi.advanceTimersByTimeAsync(5 * TIMEOUT);

    const hanging = findHanging();

    if (hanging !== null) {
      return hanging;
    }

    const id = pickSubject();

    ask("refresh()", perk.refresh());
    await answerAll();
    switchTo(id);
    ask("refresh()", perk.refresh());
    await answerAll();

    const { state } = perk.status.get();

    if (state !== "ready" || premium.get() !== getTruth()) {
      return `${id} is ${state} and ${premium.get()}, and not ${getTruth()}`;
    }

    return findWrong();
  };

  const ENDINGS: readonly [string, () => void][] = [
    ["dispose", perk.dispose],
    [
      "dispose in a listener",
      () => {
        perk.status.subscribe(perk.dispose);
        switchTo(pickSubject());
        ask("refresh()", perk.refresh());
      },
    ],
    [
      "dispose in a call",
      () => {
        watched.handleCall = perk.dispose;
        switchTo(pickSubject());
        ask("refresh()", perk.refresh());
      },
    ],
    [
      "dispose in an abort",
      () => {
        watched.handleAbort = perk.dispose;
        switchTo(pickSubject());
        ask("refresh()", perk.refresh());
      },
    ],
  ];

  const findWrongAfterDispose = async () => {
    const [name, end] = pick(ENDINGS) ?? ["dispose", perk.dispose];

    steps.push(name);
    ask("refresh()", perk.refresh());
    end();
    await answerAll();
    perk.dispose();

    const { calls } = watched.native;

    await answerAll();

    if (vi.getTimerCount() > 0) {
      return "a timer is left after dispose";
    }

    if (
      watched.native.calls > calls ||
      mock.sessions.at(0)?.disposed !== true
    ) {
      return "the session goes on after dispose";
    }

    if (seen.status.state !== "disposed" || seen.access !== "unknown") {
      return `${seen.status.state} and ${seen.access} after dispose`;
    }

    return findHanging();
  };

  tellTruth();
  ask("start()", perk.start());

  const count = Math.ceil(random() * STEPS);

  for (let step = 0; step < count; step += 1) {
    const [name, act] = pick(ACTIONS) ?? ["nothing", () => {}];

    steps.push(name);
    await act();
    await vi.advanceTimersByTimeAsync(0);

    const wrong = findWrong();

    if (wrong !== null) {
      return `${wrong}, after ${steps.join(", ")}`;
    }
  }

  const isCutOff = random() < 0.5;

  const wrong =
    (isCutOff ? null : await findWrongWhenAllAnswer()) ??
    (await findWrongAfterDispose());

  return wrong === null ? null : `${wrong}, after ${steps.join(", ")}`;
};
