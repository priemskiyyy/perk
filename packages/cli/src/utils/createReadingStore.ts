import type { AccessRow, AccessStore } from "@priemskiyyy/perk-server";

export const createReadingStore = <TTransaction>(
  store: AccessStore<TTransaction>,
): AccessStore<TTransaction> => {
  const learned = new Map<string, AccessRow>();

  const get = async (owner: string) =>
    learned.get(owner) ?? (await store.get(owner));

  return {
    get,
    change: async (owner, change) => {
      const row = change(await get(owner));

      learned.set(owner, row);

      return row;
    },
    everyone: () => store.everyone(),
    forget: async () => {},
  };
};
