import { PerkError } from "@priemskiyyy/perk";

import type { HttpEntitlement } from "src/types/HttpEntitlement";
import type { HttpRequest } from "src/types/HttpRequest";
import type { HttpSnapshot } from "src/types/HttpSnapshot";
import type { Remembered } from "src/types/internal/Remembered";
import type { RememberedOptions } from "src/types/RememberedOptions";
import type { UnknownEntitlement } from "src/types/UnknownEntitlement";
import { UNKNOWN_EVIDENCE } from "src/utils/constants/evidence";
import {
  DEFAULT_LONGEST,
  DEFAULT_PATIENCE,
  UNKNOWN_ENTITLEMENT,
} from "src/utils/constants/remembered";
import { parseRemembered } from "src/utils/internal/parseRemembered";
import { startWait } from "src/utils/internal/startWait";

const getRememberedEntitlement = <TEntitlement extends HttpEntitlement>(
  record: TEntitlement,
  now: number,
): TEntitlement | UnknownEntitlement => {
  const until = record.until ?? record.recheckAt ?? null;

  if (record.access !== "granted" || until === null) {
    return record;
  }

  if (until <= now) {
    return UNKNOWN_ENTITLEMENT;
  }

  return { ...record, recheckAt: until };
};

/**
 * The last answer, for a start without internet: wraps the `request` of
 * `http()` and keeps what it resolves. When an ordinary read fails or hangs,
 * the kept answer comes back with `cache` as its evidence. What was granted
 * stays so until its `until`, or its `recheckAt` without one, and is `unknown`
 * after it: a phone without internet cannot know whether a plan was renewed.
 * What was `verified` comes back as `unverified`, because nobody checked what
 * lay in the storage.
 *
 * `perk.refresh()` never answers from memory, so it still rejects when the
 * backend cannot be reached. Neither does a thrown `PerkError`: throw one when
 * your backend answered and the answer is a no, such as for a session that
 * ended.
 *
 * @example
 * ```ts
 * http({
 *   request: remembered({
 *     request: ({ signal }) => api.entitlements({ signal }),
 *     storage: {
 *       read: () => mmkv.getString("perk") ?? null,
 *       write: (text) => mmkv.set("perk", text),
 *     },
 *   }),
 * });
 * ```
 */
export const remembered = <TEntitlement extends HttpEntitlement>({
  request,
  storage,
  longest = DEFAULT_LONGEST,
  patience = DEFAULT_PATIENCE,
  now = Date.now,
}: RememberedOptions<TEntitlement>) => {
  let started = 0;
  let kept = 0;

  const keep = async (order: number, remembered: Remembered<TEntitlement>) => {
    if (order < kept) {
      return;
    }

    kept = order;

    try {
      await storage.write(JSON.stringify(remembered));
    } catch {
      return;
    }
  };

  const recall = async (): Promise<Remembered<TEntitlement> | null> => {
    try {
      const text = await storage.read();

      return text === null ? null : parseRemembered(text);
    } catch {
      return null;
    }
  };

  const ask = async (
    asked: HttpRequest,
  ): Promise<HttpSnapshot<TEntitlement | UnknownEntitlement>> => {
    started += 1;

    const order = started;
    const wait = startWait(patience);

    try {
      const snapshot = await request(asked);
      const saved = keep(order, { at: now(), keys: asked.keys, snapshot });

      await Promise.race([saved, wait.over]);

      return snapshot;
    } finally {
      wait.stop();
    }
  };

  const answerFromMemory = async (
    keys: readonly string[],
  ): Promise<HttpSnapshot<TEntitlement | UnknownEntitlement> | null> => {
    const last = await recall();
    const time = now();

    if (last === null || time - last.at > longest) {
      return null;
    }

    const {
      identity,
      entitlements,
      evidence = UNKNOWN_EVIDENCE,
    } = last.snapshot;

    const records = new Map(Object.entries(entitlements));

    return {
      identity,
      entitlements: Object.fromEntries(
        keys.flatMap((key) => {
          const record = records.get(key);

          if (record !== undefined) {
            return [[key, getRememberedEntitlement(record, time)]];
          }

          return last.keys.includes(key) ? [] : [[key, UNKNOWN_ENTITLEMENT]];
        }),
      ),
      evidence: {
        source: "cache",
        issuedAt: evidence.issuedAt,
        revalidatedAt: null,
        integrity:
          evidence.integrity === "verified" ? "unverified" : evidence.integrity,
      },
    };
  };

  return async (
    asked: HttpRequest,
  ): Promise<HttpSnapshot<TEntitlement | UnknownEntitlement>> => {
    const answer = ask(asked);

    if (asked.mode === "refresh") {
      return answer;
    }

    const wait = startWait(patience);

    const answerLate = async () =>
      (await answerFromMemory(asked.keys)) ?? (await answer);

    try {
      const inTime = await Promise.race([answer, wait.over]);

      return inTime ?? (await Promise.race([answer, answerLate()]));
    } catch (error) {
      if (asked.signal.aborted || error instanceof PerkError) {
        throw error;
      }

      const last = await answerFromMemory(asked.keys);

      if (last === null) {
        throw error;
      }

      return last;
    } finally {
      wait.stop();
    }
  };
};
