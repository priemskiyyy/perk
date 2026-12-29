import type { EntitlementSchema } from "@priemskiyyy/perk";

import type { ActiveHeld } from "src/types/ActiveHeld";
import type { Answer } from "src/types/Answer";
import type { EntitlementAnswer } from "src/types/EntitlementAnswer";
import type { Handle } from "src/types/Handle";
import type { ServerContext } from "src/types/internal/ServerContext";
import type { LimitAnswer } from "src/types/LimitAnswer";
import type { OpenPlan } from "src/types/OpenPlan";
import type { Owner } from "src/types/Owner";
import type { Owns } from "src/types/Owns";
import type { PastPlan } from "src/types/PastPlan";
import type { Snapshot } from "src/types/Snapshot";
import { GIFT } from "src/utils/constants/gift";
import { countAnswer } from "src/utils/internal/countAnswer";
import { createAnswer } from "src/utils/internal/createAnswer";
import { createConfigurationError } from "src/utils/internal/createConfigurationError";
import { createOwnerKey } from "src/utils/internal/createOwnerKey";
import { createSnapshot } from "src/utils/internal/createSnapshot";
import { explainAnswer } from "src/utils/internal/explainAnswer";
import { loadRows } from "src/utils/internal/loadRows";
import { refreshRow } from "src/utils/internal/refreshRow";
import { saveGift } from "src/utils/internal/saveGift";

const isLimitAnswer = (
  answer: EntitlementAnswer | LimitAnswer,
): answer is LimitAnswer => answer.access !== "granted" || "limit" in answer;

/** `null` and `""` are less than a limit of 1, too, and would let everybody in. */
const isCount = (used: unknown): used is number =>
  typeof used === "number" && Number.isFinite(used) && used >= 0;

const isPaid = ({ by }: OpenPlan) => by === "purchase" || by === "trial";

const isPaused = ({ because, returns }: PastPlan, now: number) =>
  because === "paused" && returns !== null && returns.getTime() > now;

export function createHandle<
  TSchema extends EntitlementSchema,
  TPlan extends string,
  TSource extends string,
  TTransaction,
>(
  context: ServerContext<TTransaction>,
  owners: readonly [Owner, ...Owner[]],
): Handle<TSchema, TPlan, TSource>;

export function createHandle<TTransaction>(
  context: ServerContext<TTransaction>,
  [owner, ...others]: readonly [Owner, ...Owner[]],
): object {
  const { rules, store, adapters } = context;
  const { catalog } = rules;
  const sources = [...adapters.keys()];
  const key = createOwnerKey(owner, context.owners);

  const keys = [
    key,
    ...others.map((other) => createOwnerKey(other, context.owners)),
  ];

  const createState = async (
    of: readonly string[],
    silent: readonly string[] = [],
  ): Promise<Answer> => {
    const rows = await loadRows(context, of);

    return createAnswer(rows, { now: await context.now(), rules, silent });
  };

  const state = () => createState(keys);

  const refresh = async () => {
    const asked = await Promise.all(
      keys.map((one) => refreshRow(context, { owner: one, sources })),
    );

    return createState(
      keys,
      asked.flatMap(({ silent }) => silent),
    );
  };

  const check = async (name: string, counted?: { used: unknown }) => {
    const { features } = await state();
    const feature = Object.hasOwn(features, name) ? features[name] : undefined;

    if (feature === undefined) {
      throw createConfigurationError(
        `The schema has no entitlement or limit "${name}".`,
      );
    }

    if (counted === undefined) {
      return feature;
    }

    if (!isLimitAnswer(feature)) {
      throw createConfigurationError(
        `"${name}" is an entitlement, and only a limit can be counted.`,
      );
    }

    const { used } = counted;

    if (!isCount(used)) {
      throw createConfigurationError(
        `"${name}" needs \`used\` to be a number of at least 0, and not ${typeof used === "number" ? used : typeof used}.`,
      );
    }

    return countAnswer(feature, used);
  };

  const owns = async (plan: string): Promise<Owns> => {
    const { plans, missing } = await refresh();

    const from = plans.find((one) =>
      catalog.plans.get(one.plan)?.brings.includes(plan),
    );

    if (from !== undefined) {
      return { status: "yes", from };
    }

    const paid = plans.find(isPaid);

    if (paid !== undefined) {
      return { status: "another", from: paid };
    }

    const now = await context.now();
    const { was } = await createState([key]);
    const paused = was.find((past) => isPaused(past, now));

    if (paused !== undefined) {
      return { status: "paused", was: paused };
    }

    return { status: missing.length === 0 ? "no" : "unknown" };
  };

  const manage = async () => {
    const { plans, was } = await createState([key]);

    const [source] = [
      ...plans.filter(isPaid),
      ...was.filter(
        ({ because }) => because === "payment" || because === "paused",
      ),
    ].map((one) => one.source);

    if (source === undefined) {
      return null;
    }

    const url = await adapters.get(source)?.manage?.(key);

    if (url === undefined || url === null) {
      return null;
    }

    return { source, url };
  };

  const changeGift = async (
    plan: string,
    createGift: (now: number) => ActiveHeld | null,
  ) => {
    if (!catalog.plans.has(plan)) {
      throw createConfigurationError(`There is no plan "${plan}" to give.`);
    }

    const now = await context.now();
    const gift = createGift(now);

    await store.change(key, (row) => saveGift(row, { plan, gift, now }), null);
  };

  const snapshot = async (
    {
      mode,
    }: {
      mode: "normal" | "refresh";
    } = { mode: "normal" },
  ): Promise<Snapshot> => {
    const isRefresh = mode === "refresh";
    const current = await (isRefresh ? refresh() : state());

    return createSnapshot(current, {
      identity: { id: owner.id, key },
      now: await context.now(),
      isFresh: isRefresh && current.missing.length === 0,
      rules,
    });
  };

  return {
    check,
    state,
    refresh,
    owns,
    manage,
    gift: {
      give: async (plan, { until }) => {
        if (until !== null && Number.isNaN(until.getTime())) {
          throw createConfigurationError(
            "A gift needs a real date as its end, or `null` for no end.",
          );
        }

        await changeGift(plan, (now) => ({
          plan,
          status: "active",
          by: GIFT,
          ends: until === null ? null : { at: until, then: "closes" },
          trouble: null,
          since: new Date(now),
          isTest: false,
        }));
      },
      revoke: (plan) => changeGift(plan, () => null),
    },
    explain: async () =>
      explainAnswer(await state(), { owner: key, now: await context.now() }),
    forget: () => store.forget(key),
    snapshot,
  } satisfies Record<keyof Handle, unknown> & Omit<Handle, "check">;
}
