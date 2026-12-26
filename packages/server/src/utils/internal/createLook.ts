import type { PartOrder, PartTools, Tools } from "@priemskiyyy/relay";

import type { LookKind } from "src/types/internal/LookKind";
import type { ServerContext } from "src/types/internal/ServerContext";
import type { WaitingKind } from "src/types/internal/WaitingKind";
import type { SourceFacts } from "src/types/SourceFacts";
import { AFTER_FAILURE, AFTER_TROUBLE } from "src/utils/constants/again";
import { askShop } from "src/utils/internal/askShop";
import { askShops } from "src/utils/internal/askShops";
import { createLookResult } from "src/utils/internal/createLookResult";
import { createWaitingLook } from "src/utils/internal/createWaitingLook";
import { isOwnerKey } from "src/utils/internal/isOwnerKey";
import { listDoubts } from "src/utils/internal/listDoubts";
import { shareTransaction } from "src/utils/internal/shareTransaction";

const isGoingOn = ({ held }: SourceFacts) =>
  held.some((one) => one.status === "active" && one.ends?.then !== "closes");

const readOwner = async <TTransaction>(
  { adapters }: ServerContext<TTransaction>,
  { source, id }: { source: string; id: string },
) => {
  const adapter = adapters.get(source);

  if (adapter?.toOwner === undefined) {
    return id;
  }

  return adapter.toOwner(id);
};

export const createLook =
  <TTransaction, TJobTransaction>(
    context: ServerContext<TTransaction>,
    {
      source,
      part,
      kind,
    }: { source: string; part: PartTools<TJobTransaction>; kind: LookKind },
  ) =>
  async (
    { id }: { id: string },
    { job: { isLast }, finish }: Tools<TJobTransaction>,
  ): Promise<void> => {
    const { store, rules, onTrouble } = context;

    const isKnown = kind === "again" || kind === "waiting";
    const isWaiting = kind === "waiting" || kind === "newcomer";

    const order = (look: PartOrder) =>
      finish((transaction) => part.add([look], { tx: transaction }));

    const waitAnHour = async (
      error: unknown,
      look: { owner: string; kind: WaitingKind },
    ) => {
      if (!isLast && !isWaiting) {
        throw error;
      }

      await order(createWaitingLook({ source, ...look }, AFTER_TROUBLE));
      onTrouble({ adapter: source, error });
    };

    const owner = await readOwner(context, { source, id }).catch(
      async (error: unknown) => {
        await waitAnHour(error, {
          owner: id,
          kind: isKnown ? "waiting" : "newcomer",
        });

        return null;
      },
    );

    if (owner === null || !isOwnerKey(owner)) {
      return;
    }

    const saved = await store.get(owner);

    if (saved === null && isKnown) {
      return;
    }

    const asked = await context.now();

    const answer = await askShop(context, { source, owner, now: asked }).catch(
      async (error: unknown) => {
        if (saved !== null && kind === "first") {
          await order({
            job: "later",
            input: { source, owner },
            key: `silent:${source}:${owner}`,
            until: "started",
            lane: "",
            in: AFTER_FAILURE,
          });

          return null;
        }

        await waitAnHour(error, {
          owner,
          kind: saved === null ? "newcomer" : "waiting",
        });

        return null;
      },
    );

    if (answer === null) {
      return;
    }

    const doubtful = listDoubts(saved, { now: asked, rules })
      .map((doubt) => doubt.source)
      .filter((name) => name !== source);

    const others = await askShops(context, {
      sources: doubtful,
      owner,
      now: asked,
    });

    const answers = [answer, ...others];

    if (saved === null && !answers.some(({ facts }) => isGoingOn(facts))) {
      return;
    }

    const now = await context.now();

    await finish(async (transaction) => {
      const found: { orders: PartOrder[] } = { orders: [] };

      await store.change(
        owner,
        (before) => {
          if (before === null && saved !== null) {
            throw new Error("They were forgotten while the shop answered.");
          }

          const { row, orders } = createLookResult(before, {
            source,
            owner,
            answers,
            asked,
            now,
            context,
          });

          found.orders = orders;

          return row;
        },
        shareTransaction<TTransaction>(transaction),
      );

      await part.add(found.orders, { tx: transaction });
    });
  };
