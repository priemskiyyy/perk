/**
 * Most shops of the web have ids of their own for a customer. Keep them where
 * you keep your people, and answer here who is who. `null` and `undefined` are
 * nobody. An owner without a type before it is your first type of owner, so a
 * team is asked for as `team:42`.
 *
 * @example
 * ```ts
 * const customers: ShopCustomers = {
 *   idOf: (owner) => db.customers.findId(owner),
 *   ownerOf: (id) => db.customers.findOwner(id),
 * };
 * ```
 */
export type ShopCustomers = {
  idOf: (owner: string) => Promise<string | null | undefined>;
  ownerOf: (id: string) => Promise<string | null | undefined>;
};
