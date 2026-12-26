import type { ContextOptions } from "src/types/internal/ContextOptions";
import type { ServerContext } from "src/types/internal/ServerContext";
import { toMilliseconds } from "src/utils/common/toMilliseconds";
import { checkAdapters } from "src/utils/internal/checkAdapters";
import { createCatalog } from "src/utils/internal/createCatalog";
import { createMark } from "src/utils/internal/createMark";
import { listSold } from "src/utils/internal/listSold";

const reportTrouble = ({
  adapter,
  error,
}: {
  adapter: string;
  error: unknown;
}) => {
  console.error(`perk-server: ${adapter} does not answer.`, error);
};

export const createContext = <TSource extends string, TTransaction>({
  schema,
  plans,
  store,
  adapters,
  owners = ["user"],
  lateRenewal = "1d",
  testPurchases = "open",
  onTrouble = reportTrouble,
  now = Date.now,
}: ContextOptions<TSource, TTransaction>): ServerContext<TTransaction> => {
  const catalog = createCatalog(schema, plans);
  const shops = new Map(Object.entries(adapters));

  const isSource = (name: string): name is TSource => shops.has(name);

  checkAdapters(shops, catalog);

  return {
    rules: {
      catalog,
      marks: new Map(
        [...shops].map(([name, shop]) => [name, createMark(shop.plans)]),
      ),
      sold: new Map(
        [...shops].map(([name, shop]) => [
          name,
          listSold(shop.plans).map(({ plan }) => plan),
        ]),
      ),
      lateRenewal: toMilliseconds(lateRenewal),
      testPurchases,
    },
    owners,
    adapters: shops,
    store,
    now: async () => now(),
    onTrouble: ({ adapter, error }) => {
      if (!isSource(adapter)) {
        return;
      }

      try {
        onTrouble({ adapter, error });
      } catch (failure) {
        reportTrouble({ adapter, error: failure });
      }
    },
  };
};
