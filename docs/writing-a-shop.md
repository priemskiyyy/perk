---
description: "How to write a shop for perk-server: read what an owner holds, throw when the shop is down, name whom a webhook is about, and prove it with the conformance suite."
---

# Writing a shop

A shop of [`perk-server`](purchases.md) is a place where people pay. There are nine of them in the package. Yours can be anything else that knows who paid: another provider, your own invoices, or the contracts that your sales team keeps by hand. The example here is the last one.

A shop decides nothing. It says what somebody has there, in the words that every shop uses, and your plans say what that opens. If you want an adapter for the Perk of your app instead, see [Writing an adapter](writing-an-adapter.md).

## What it says

`read` answers with a list of `Held`, one for each plan that somebody has or had:

<!-- examples/server/src/contracts.ts -->

```ts
running: (plan, { from, until }) => ({
  plan,
  status: "active",
  by: "purchase",
  ends: { at: until, then: "renews" },
  trouble: null,
  since: from,
  isTest: false,
}),
canceled: (plan, { from, until }) => ({
  plan,
  status: "active",
  by: "purchase",
  ends: { at: until, then: "closes" },
  trouble: null,
  since: from,
  isTest: false,
}),
unpaid: (plan, { until }) => ({
  plan,
  status: "over",
  because: "payment",
  at: until,
  returns: null,
}),
```

The table is a `Record` over the status of a contract. When the office invents another status, this file stops compiling, and nobody is locked out by a word that you did not know.

| Field     | Say                                                                                                  |
| --------- | ---------------------------------------------------------------------------------------------------- |
| `status`  | `active` while the shop lets them in, also when a card was declined and the shop still waits         |
| `ends`    | The day, and whether it `renews` or `closes` then. `null` is for ever, or that the shop does not say |
| `trouble` | `payment` while the shop waits for a payment                                                         |
| `because` | Why it is over: `ended`, `payment`, `refunded` or `paused`                                           |
| `returns` | When a paused one comes back, if that is known                                                       |
| `isTest`  | Whether no real money was paid                                                                       |

## The adapter

<!-- examples/server/src/contracts.ts -->

```ts
return {
  name: "contracts",
  plans,
  sender: standard({
    secrets,
    follow: {
      owner: follow({
        on: ["contract.*"],
        data: z.object({ customer: z.string() }),
        id: ({ customer }) => customer,
      }),
    },
  }),
  tell: (owner) => ({ type: "contract.changed", data: { customer: owner } }),
  read: async (owner) => {
    const contract = await api.findContract(owner);

    if (contract === null) {
      return [];
    }

    return names
      .filter((plan) => plans[plan] === contract.tier)
      .map((plan) => TELL[contract.status](plan, contract));
  },
};
```

- **`read` throws when it does not know.** An empty list means "nothing here", and takes away what somebody had. A shop that is down, an answer that you cannot read and a page that is missing all have to throw. Then what was known stays, and Perk asks again. An answer of another shape, or with a date that is none, counts as an outage, too.
- **`read` tells everything.** A plan that you leave out is gone. So read every page.
- **`sender` checks the webhooks**, and only says whom one is about. It is a sender of [Dock](https://www.npmjs.com/package/@priemskiyyy/dock): `standard` for everybody who follows [Standard Webhooks](https://www.standardwebhooks.com), or your own. What a webhook says about a plan is never used.
- **`tell` is such a webhook**, for tests and the playground.

Three more are there when you need them. `toOwner` goes from the shop's id in a webhook to your owner, and gives an id of yours back as it is. When a customer's id there could be an owner of yours, let `sender` put the shop's name in front of it, as in `contracts/42`, so that nobody is ever taken for somebody else. `manage` gives the page where somebody cancels. `check` lists what is wrong between your plans and what the shop sells, for `perk check`.

The type of the plans comes from what you are given, so a plan that this shop does not know stops the compiler here, too:

<!-- examples/server/src/contracts.ts -->

```ts
export const contracts = <
  const TSold extends { readonly [plan: string]: string | null },
>({
  api,
  webhook: { secrets },
  plans,
}: {
  api: ContractsApi;
  webhook: Webhook;
  plans: TSold;
}): ServerEntitlementAdapter<keyof TSold & string, TSold> => {
```

## Prove it

`testServerEntitlementAdapter` registers the rules as tests, over a fake of your shop. Each state has to be told in the right words with the right dates, nobody is an empty list, an outage throws, and a webhook is about the right person:

<!-- examples/server/src/contracts.test.ts -->

```ts
testServerEntitlementAdapter({
  name: "contracts",
  without: ["late", "paused"],
```

`without` names what your shop has no word for. The fake says each state in the shop's own words, and goes down when it is told to:

<!-- examples/server/src/contracts.test.ts -->

```ts
      goDown: () => {
        isDown = true;
      },
```

The suite cannot know whether your fake answers as the shop does. Compare it with a real answer of their sandbox before you trust it.

`createTestPerk` and `attack` need nothing more: they run your real server, with your plans, and exchange the shop for one that does as it is told.
