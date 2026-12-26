# @priemskiyyy/perk

Provider-independent, typed, reactive entitlement state: `unknown`, `granted` or `denied`, with safe account switching and honest evidence.

```ts
import { entitlement, limit, Perk } from "@priemskiyyy/perk";

const perk = new Perk({
  adapter,
  schema: {
    premium: entitlement(),
    exports: entitlement({ key: "pro_exports" }),
    widgets: limit(),
  },
});

await perk.start({ identity: "user_42" });

const premium = perk.entitlement("premium");

premium.get();
premium.subscribe(() => render(premium.get()));
perk.limit("widgets").get(); // 5 | "unlimited" | "unknown"
await perk.identity(null);
```

`entitlement({ key? })` declares one entitlement; `key` maps it to the provider's name. `limit({ key? })` declares how many of something the subject may have, over an adapter that knows amounts. The `Perk` exposes `start`, `identity`, `refresh`, `dispose`, `status`, `native` (the provider SDK), `snapshot` (the provider's raw snapshot, such as `CustomerInfo`) and `diagnostics` (a view for inspectors and logs, with no user id and no provider payload). A handle exposes `get`, `subscribe`, `status`, `native` and `refresh`. Every error Perk creates is a `PerkError` with a `code`. Pass `now` to replace the clock behind `observedAt` and rechecks, which defaults to `Date.now`, and `timeout` to bound each provider call, 10 seconds by default.

`createEntitlementAdapter` wraps a provider mapping with the adapter contract's bookkeeping. `@priemskiyyy/perk/mock` provides `createTestPerk`, your own Perk with a mock behind it for the tests of your components, and `createMockAdapter`, the adversarial provider under it. `@priemskiyyy/perk/testing` provides `testEntitlementAdapter`, the conformance suite every adapter runs. See the [repository README](https://github.com/priemskiyyy/perk#readme).
