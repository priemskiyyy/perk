import { dock } from "@priemskiyyy/dock";
import { job, part } from "@priemskiyyy/relay";
import type { Part, PartTools } from "@priemskiyyy/relay";

import type { AccessPart } from "src/types/AccessPart";
import type { ServerContext } from "src/types/internal/ServerContext";
import type { Owner } from "src/types/Owner";
import { ANYTHING } from "src/utils/constants/anything";
import { OWNER_TOPIC } from "src/utils/constants/topic";
import { createChangeWork } from "src/utils/internal/createChangeWork";
import { createLaterWork } from "src/utils/internal/createLaterWork";
import { createLook } from "src/utils/internal/createLook";
import { createLookOrder } from "src/utils/internal/createLookOrder";
import { createOwnerKey } from "src/utils/internal/createOwnerKey";
import { listRound } from "src/utils/internal/listRound";

export function createAccessPart<
  TType extends string,
  TPlan extends string,
  TSource extends string,
  TTransaction,
>(context: ServerContext<TTransaction>): AccessPart<TType, TPlan, TSource>;

export function createAccessPart<TTransaction>(
  context: ServerContext<TTransaction>,
): Part<unknown, object> {
  const { adapters, owners, store } = context;
  const sources = [...adapters.keys()];

  const { rules } = dock(
    Object.fromEntries(
      [...adapters].map(([source, { sender }]) => [source, sender]),
    ),
  )["~relay"];

  return part<unknown, object>({
    jobs: {
      ...rules.jobs,
      later: job({ input: ANYTHING }),
      changed: job({
        input: ANYTHING,
        lane: { by: () => "", atOnce: 1 },
      }),
    },
    isList: () => false,
    send: rules.send,
    open: (tools) => ({
      ...rules.open(tools),
      look: (owner: Owner) => {
        const key = createOwnerKey(owner, owners);

        return tools.add(
          sources.map((source) => createLookOrder(source, key)),
          { tx: "none" },
        );
      },
    }),
    handle: <TJobTransaction>(
      handlers: unknown,
      tools: PartTools<TJobTransaction>,
    ) => {
      const followers = sources.map((source) => [
        source,
        {
          follow: {
            [OWNER_TOPIC]: {
              everyone: async () => {
                for await (const looks of listRound(source, store.everyone())) {
                  await tools.add(looks, { tx: "none" });
                }

                return [];
              },
              look: createLook(context, { source, part: tools, kind: "first" }),
            },
          },
        },
      ]);

      return {
        ...rules.handle(Object.fromEntries(followers), tools),
        later: createLaterWork(context, tools),
        changed: createChangeWork<TJobTransaction>(handlers),
      };
    },
  });
}
