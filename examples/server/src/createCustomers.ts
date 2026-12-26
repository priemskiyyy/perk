import type { ShopCustomers } from "@priemskiyyy/perk-server";

type People = {
  findCustomerId: (owner: string) => Promise<string | null>;
  findOwner: (customerId: string) => Promise<string | null>;
};

export const createCustomers = (people: People) => {
  const customers: ShopCustomers = {
    idOf: (owner) => people.findCustomerId(owner),
    ownerOf: (id) => people.findOwner(id),
  };

  return customers;
};
