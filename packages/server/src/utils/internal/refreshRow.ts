import type { AccessRow } from "src/types/AccessRow";
import type { ServerContext } from "src/types/internal/ServerContext";
import { askShops } from "src/utils/internal/askShops";
import { saveAnswers } from "src/utils/internal/saveAnswers";

export const refreshRow = async <TTransaction>(
  context: ServerContext<TTransaction>,
  { owner, sources }: { owner: string; sources: readonly string[] },
): Promise<{ row: AccessRow | null; silent: string[] }> => {
  const { store } = context;
  const now = await context.now();
  const answers = await askShops(context, { sources, owner, now });

  const silent = sources.filter(
    (source) => !answers.some((answer) => answer.source === source),
  );

  if (answers.length === 0) {
    return { row: await store.get(owner), silent };
  }

  const row = await store.change(
    owner,
    (before) => saveAnswers(before, answers),
    null,
  );

  return { row, silent };
};
