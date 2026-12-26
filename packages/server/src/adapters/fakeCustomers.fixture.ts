import type { ShopCustomers } from "src/types/ShopCustomers";

export const createFakeCustomers = (prefix: string): ShopCustomers => ({
  idOf: async (owner) => (owner === "stranger" ? null : `${prefix}${owner}`),
  ownerOf: async (id) =>
    id === `${prefix}stranger` ? null : id.slice(prefix.length),
});

export const fakeCustomers = createFakeCustomers("cus_");
