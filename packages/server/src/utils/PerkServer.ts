import type { EntitlementSchema } from "@priemskiyyy/perk";

import type { AccessPart } from "src/types/AccessPart";
import type { Handle } from "src/types/Handle";
import type { ServerContext } from "src/types/internal/ServerContext";
import type { Owner } from "src/types/Owner";
import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PaidPlan } from "src/types/PaidPlan";
import type { PerkServerOptions } from "src/types/PerkServerOptions";
import type { PlansInput } from "src/types/PlansInput";
import type { ServerAdapters } from "src/types/ServerAdapters";
import type { ServerExchange } from "src/types/ServerExchange";
import { createAccessPart } from "src/utils/internal/createAccessPart";
import { createContext } from "src/utils/internal/createContext";
import { createHandle } from "src/utils/internal/createHandle";

/**
 * Who may use what, wherever they paid. The shops say who has what, your
 * `plans` say what that opens, and every question is answered from both.
 *
 * Constructing one asks nobody. A shop is asked when somebody comes for the
 * first time, after its webhooks, before a plan ends, and once a day.
 *
 * @example
 * ```ts
 * const perk = new PerkServer({
 *   schema: { allQuotes: entitlement(), widgets: limit() },
 *   plans: {
 *     free: { allQuotes: false, widgets: 1 },
 *     premium: { allQuotes: true, widgets: 5 },
 *   },
 *   store: postgres({ store: jobs }),
 *   adapters: { web: polar({ sdk, webhook, plans: { premium } }) },
 * });
 *
 * const { access } = await perk.for({ type: "user", id }).check("allQuotes");
 * ```
 */
export class PerkServer<
  const TSchema extends EntitlementSchema,
  const TPlans extends PlansInput,
  const TAdapters extends ServerAdapters<NoInfer<PaidPlan<TPlans>>>,
  const TOwners extends OwnerTypes = readonly ["user"],
  TTransaction = unknown,
> {
  #context: ServerContext<TTransaction>;

  /**
   * What the server was made with.
   *
   * @example
   * ```ts
   * const names = Object.keys(perk.options.adapters);
   * ```
   */
  readonly options: PerkServerOptions<
    TSchema,
    TPlans,
    TAdapters,
    TOwners,
    TTransaction
  >;

  /**
   * The jobs of this server, for Relay.
   *
   * @example
   * ```ts
   * const relay = new Relay({ store, jobs: { perk: perk.jobs } });
   * ```
   */
  readonly jobs: AccessPart<
    TOwners[number],
    PaidPlan<TPlans>,
    keyof TAdapters & string
  >;

  constructor(
    options: PerkServerOptions<
      TSchema,
      TPlans,
      TAdapters,
      TOwners,
      TTransaction
    >,
  ) {
    this.options = options;
    this.#context = createContext<keyof TAdapters & string, TTransaction>(
      options,
    );
    this.jobs = createAccessPart(this.#context);
  }

  /**
   * Somebody, and everything there is to ask about them. The first owner is
   * the person, and the others lend them their plans.
   *
   * @example
   * ```ts
   * const ada = perk.for({ type: "user", id }, { type: "team", id: teamId });
   *
   * await ada.check("widgets", { used: 3 });
   * ```
   */
  for = (
    owner: Owner<TOwners[number]>,
    ...others: Owner<TOwners[number]>[]
  ): Handle<TSchema, PaidPlan<TPlans>, (keyof TAdapters & string) | "gift"> =>
    createHandle(this.#context, [owner, ...others]);

  /**
   * The same server with something else exchanged, such as the store of a
   * test, or one of its shops.
   *
   * @example
   * ```ts
   * const strict = perk.with({ testPurchases: "ignore" });
   * ```
   */
  with<TOther = TTransaction>(
    exchange: ServerExchange<TAdapters, TOther>,
  ): PerkServer<TSchema, TPlans, TAdapters, TOwners, TOther>;

  with({
    adapters,
    ...others
  }: ServerExchange<TAdapters, TTransaction>): object {
    return new PerkServer<TSchema, TPlans, TAdapters, TOwners, TTransaction>({
      ...this.options,
      ...others,
      adapters: { ...this.options.adapters, ...adapters },
    });
  }
}
