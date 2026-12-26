import type { Owner } from "@priemskiyyy/perk-server";

import type { Change } from "src/types/Change";

type Hear = (change: Change) => void;

const isSame = (one: Owner, other: Owner) =>
  one.type === other.type && one.id === other.id;

export const createNews = () => {
  const listeners = new Set<{ owners: readonly Owner[]; hear: Hear }>();

  return {
    tell: (change: Change) => {
      for (const { owners, hear } of listeners) {
        if (owners.some((owner) => isSame(owner, change.owner))) {
          hear(change);
        }
      }
    },
    listen: (owners: readonly Owner[], hear: Hear) => {
      const listener = { owners, hear };

      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
};
