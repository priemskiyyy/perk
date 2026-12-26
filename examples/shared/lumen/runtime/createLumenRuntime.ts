import { Perk, PerkError } from "@priemskiyyy/perk";
import { http, remembered } from "@priemskiyyy/perk-http";

import { LUMEN_SCHEMA } from "examples/shared/lumen/constants/lumenSchema";
import { NO_STORAGE } from "examples/shared/lumen/constants/noStorage";
import {
  PERK_PATIENCE,
  PERK_TIMEOUT,
  SWITCHES_LENGTH,
  TIMELINE_LENGTH,
} from "examples/shared/lumen/constants/runtime";
import type { AccountId } from "examples/shared/lumen/types/AccountId";
import type { EntitlementBackend } from "examples/shared/lumen/types/EntitlementBackend";
import type { LumenRuntime } from "examples/shared/lumen/types/LumenRuntime";
import type { SwitchAttempt } from "examples/shared/lumen/types/SwitchAttempt";
import type { SwitchResult } from "examples/shared/lumen/types/SwitchResult";
import type { TextStorage } from "examples/shared/lumen/types/TextStorage";
import type { TimelineEntry } from "examples/shared/lumen/types/TimelineEntry";
import { createEventLog } from "examples/shared/lumen/utils/createEventLog";
import { createValueStore } from "examples/shared/lumen/utils/createValueStore";
import { getTimelineEntries } from "examples/shared/lumen/utils/getTimelineEntries";

type LumenRuntimeOptions = {
  backend: EntitlementBackend;
  memory?: TextStorage;
  now?: () => number;
};

const getFailure = (error: unknown): SwitchResult => {
  if (!(error instanceof PerkError)) {
    return { state: "failed", code: "IDENTITY_FAILED" };
  }

  if (error.code === "SUPERSEDED") {
    return { state: "superseded" };
  }

  return { state: "failed", code: error.code };
};

export const createLumenRuntime = ({
  backend,
  memory = NO_STORAGE,
  now = Date.now,
}: LumenRuntimeOptions): LumenRuntime => {
  const perk = new Perk({
    adapter: http({
      request: remembered({
        request: backend.request,
        storage: memory,
        patience: PERK_PATIENCE,
        now,
      }),
      identify: backend.identify,
    }),
    schema: LUMEN_SCHEMA,
    timeout: PERK_TIMEOUT,
    now,
  });

  const timeline = createEventLog<TimelineEntry>(TIMELINE_LENGTH);
  const switches = createValueStore<SwitchAttempt[]>([]);

  let nextId = 1;
  let previous = perk.diagnostics.get();

  const stopTimeline = perk.diagnostics.subscribe(() => {
    const next = perk.diagnostics.get();

    for (const change of getTimelineEntries(previous, next)) {
      timeline.add({ ...change, id: nextId, at: now() });
      nextId += 1;
    }

    previous = next;
  });

  const settleSwitch = (id: number, result: SwitchResult) => {
    switches.set(
      switches
        .get()
        .map((attempt) =>
          attempt.id === id ? { ...attempt, result } : attempt,
        ),
    );
  };

  return {
    perk,
    timeline: timeline.log,
    switches,
    now,
    start: (account: AccountId | null) => {
      perk.start({ identity: account }).catch(() => {});
    },
    switchAccount: (account) => {
      const attempt: SwitchAttempt = {
        id: nextId,
        account,
        at: now(),
        result: { state: "pending" },
      };

      nextId += 1;
      switches.set([attempt, ...switches.get()].slice(0, SWITCHES_LENGTH));
      perk.identity(account).then(
        () => settleSwitch(attempt.id, { state: "completed" }),
        (error: unknown) => settleSwitch(attempt.id, getFailure(error)),
      );
    },
    refresh: () => {
      perk.refresh().catch(() => {});
    },
    dispose: () => {
      stopTimeline();
      perk.dispose();
    },
  };
};
