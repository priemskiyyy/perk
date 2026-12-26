import type { ShopCustomers } from "src/types/ShopCustomers";
import { toKnownId } from "src/utils/internal/toKnownId";

export const createMarkedOwnerSearch =
  ({ ownerOf }: ShopCustomers, prefix: string) =>
  async (id: string): Promise<string | null> =>
    id.startsWith(prefix)
      ? toKnownId(await ownerOf(id.slice(prefix.length)))
      : id;
