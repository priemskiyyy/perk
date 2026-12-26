import type { AccessRow } from "src/types/AccessRow";
import type { ServerContext } from "src/types/internal/ServerContext";
import { createAnswer } from "src/utils/internal/createAnswer";
import { listDoubts } from "src/utils/internal/listDoubts";
import { refreshRow } from "src/utils/internal/refreshRow";

export const loadRows = async <TTransaction>(
  context: ServerContext<TTransaction>,
  owners: readonly string[],
): Promise<(AccessRow | null)[]> => {
  const { store, rules } = context;

  const saved = await Promise.all(
    owners.map(async (owner) => ({ owner, row: await store.get(owner) })),
  );

  const now = await context.now();
  const rows = saved.map(({ row }) => row);
  const { features } = createAnswer(rows, { now, rules });

  const isAnyUnknown = Object.values(features).some(
    ({ access }) => access === "unknown",
  );

  return Promise.all(
    saved.map(async ({ owner, row }) => {
      const sources = listDoubts(row, { now, rules })
        .filter(({ isNew }) => isNew || isAnyUnknown)
        .map(({ source }) => source);

      if (sources.length === 0) {
        return row;
      }

      return (await refreshRow(context, { owner, sources })).row;
    }),
  );
};
