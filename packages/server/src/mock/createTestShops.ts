import { createMockAdapter } from "src/mock/createMockAdapter";
import type { TestShop } from "src/types/internal/TestShop";
import type { ServerAdapters } from "src/types/ServerAdapters";

export const createTestShops = (
  adapters: ServerAdapters,
): ReadonlyMap<string, TestShop> =>
  new Map(
    Object.entries(adapters).map(([name, real]) => [
      name,
      {
        name,
        real,
        mock: createMockAdapter({ plans: real.plans, like: real }),
      },
    ]),
  );
