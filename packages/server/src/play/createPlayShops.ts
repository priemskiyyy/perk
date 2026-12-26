import { randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import { parseShops } from "src/play/parseShops";
import { renewPurchase } from "src/mock/renewPurchase";
import type { MockCustomers } from "src/types/internal/MockCustomers";
import { createConfigurationError } from "src/utils/internal/createConfigurationError";

type Shops = ReturnType<typeof parseShops>;

const readShops = (file: string): Shops => {
  if (!existsSync(file)) {
    return {};
  }

  try {
    return parseShops(readFileSync(file, "utf8"));
  } catch (error) {
    throw createConfigurationError(
      `The playground cannot read ${file}. Repair it, or delete it and begin again. ${error instanceof Error ? error.message : ""}`,
    );
  }
};

const writeShops = (file: string, shops: Shops) => {
  const draft = `${file}.${randomUUID()}`;

  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(draft, `${JSON.stringify(shops, null, 2)}\n`);
  renameSync(draft, file);
};

export const createPlayShops = (
  names: readonly string[],
  file: string,
): ReadonlyMap<string, MockCustomers> =>
  new Map(
    names.map((name) => [
      name,
      {
        get: (owner) => {
          const { [name]: owners = {} } = readShops(file);

          return owners[owner]?.map((purchase) =>
            renewPurchase(purchase, Date.now()),
          );
        },
        set: (owner, purchases) => {
          const shops = readShops(file);

          writeShops(file, {
            ...shops,
            [name]: { ...shops[name], [owner]: purchases },
          });
        },
      },
    ]),
  );
