import type { PartOrder } from "@priemskiyyy/relay";

import type { AccessRow } from "src/types/AccessRow";
import type { ServerContext } from "src/types/internal/ServerContext";
import type { ShopAnswer } from "src/types/internal/ShopAnswer";
import { AFTER_SILENCE } from "src/utils/constants/again";
import { createAnswer } from "src/utils/internal/createAnswer";
import { createChanges } from "src/utils/internal/createChanges";
import { createWaitingLook } from "src/utils/internal/createWaitingLook";
import { getNextLook } from "src/utils/internal/getNextLook";
import { parseOwnerKey } from "src/utils/internal/parseOwnerKey";
import { saveAnswers } from "src/utils/internal/saveAnswers";

export const createLookResult = (
  before: AccessRow | null,
  {
    source,
    owner,
    answers,
    asked,
    now,
    context: { rules, owners },
  }: {
    source: string;
    owner: string;
    answers: readonly ShopAnswer[];
    asked: number;
    now: number;
    context: Pick<ServerContext<never>, "rules" | "owners">;
  },
): { row: AccessRow; orders: PartOrder[] } => {
  const { catalog, lateRenewal } = rules;
  const row = saveAnswers(before, answers);
  const answer = createAnswer([row], { now, rules });
  const next = getNextLook(answer, { now, lateRenewal });

  const looks: PartOrder[] =
    next === null
      ? []
      : [
          {
            job: "later",
            input: { source, owner },
            key: `${source}:${owner}:${next}`,
            until: "started",
            lane: "",
            in: `${Math.max(0, next - now)}ms`,
          },
        ];

  if (answer.missing.length > 0) {
    return {
      row,
      orders: [
        ...looks,
        ...answer.missing.map((shop) =>
          createWaitingLook(
            { source: shop, owner, kind: "again" },
            AFTER_SILENCE,
          ),
        ),
      ],
    };
  }

  const { told, changes } = createChanges(row, {
    owner: parseOwnerKey(owner, owners),
    answer,
    now: asked,
    catalog,
  });

  return {
    row: { ...row, told },
    orders: [
      ...looks,
      ...changes.map((input): PartOrder => ({
        job: "changed",
        input,
        key: null,
        until: "forever",
        lane: owner,
      })),
    ],
  };
};
