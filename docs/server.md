---
description: "Perk on the server: one Perk per request over a fixed-subject adapter, failing closed on anything but granted, disposing in finally, and how the React hooks render on the server."
---

# Server

On a server, many users share one process, so a Perk never outlives the request it serves. Create one per request, over an adapter bound to that request's subject, start it, decide, and dispose it.

## One Perk per request

```ts
import { createEntitlementAdapter, entitlement, Perk } from "@priemskiyyy/perk";
import type { AdapterSnapshot } from "@priemskiyyy/perk";

type Grants = { customerId: string; features: string[] };

const schema = { exports: entitlement() };

const billingFor = (customerId: string) =>
  createEntitlementAdapter<BillingClient, Grants, null>({
    name: "billing",
    open: ({ now }) => ({
      native: billing,
      read: async ({ signal }): Promise<AdapterSnapshot<Grants, null>> => {
        const grants = await billing.grants(customerId, { signal });
        const features = new Set(grants.features);

        return {
          identity: { id: customerId, key: customerId },
          native: grants,
          entitlement: (key) => ({
            access: features.has(key) ? "granted" : "denied",
            native: null,
            recheckAt: null,
          }),
          evidence: {
            source: "network",
            issuedAt: null,
            revalidatedAt: now(),
            integrity: "unknown",
          },
        };
      },
      dispose: () => {},
    }),
  });

export const canExport = async (customerId: string) => {
  const perk = new Perk({
    adapter: billingFor(customerId),
    schema,
    timeout: 3_000,
  });

  try {
    await perk.start();

    return perk.entitlement("exports").get() === "granted";
  } finally {
    perk.dispose();
  }
};
```

`billing` stands for your own billing or database client. The adapter has no `identity` method, so its subject is fixed: `perk.identity()` rejects with `UNSUPPORTED`, and nothing in a request can move this Perk to another customer. The read runs once, at `start()`, and `dispose()` releases the session and cancels any recheck.

Never share one Perk across requests, and never switch one between requests' users: concurrent requests would wait on each other's switches, and every request would be one switch away from reading another customer's access.

## Fail closed

On the client, `unknown` renders as a placeholder. On the server, a resource needs a decision now, so allow only `granted`. `unknown` is still not a denial: it means Perk could not prove access, which on the server is a reason to refuse. When `start()` rejects, the provider could not answer at all; tell the two apart when it helps the client retry:

```ts
import { PerkError } from "@priemskiyyy/perk";

app.post("/exports", async (request, response) => {
  let allowed: boolean;

  try {
    allowed = await canExport(request.user.customerId);
  } catch (error) {
    if (error instanceof PerkError && error.code === "TIMEOUT") {
      response.status(503).end();

      return;
    }

    throw error;
  }

  if (!allowed) {
    response.status(403).end();

    return;
  }

  response.json(await createExport(request.body));
});
```

Set a `timeout` that fits your request budget. It bounds each provider call, 10 seconds by default.

## When people buy at more than one place

A Perk per request reads one authority. When some people pay at RevenueCat on the phone, others at Polar or Stripe on the web, and a team pays for its members, [`perk-server`](purchases.md) puts it together. It takes the webhooks, asks the shops, keeps what they said, and answers for all of them at once. Your app's Perk reads it through `@priemskiyyy/perk-http`.

## Server adapters

There are adapters for Stripe Entitlements, Chargebee, Stigg, Autumn, OpenMeter, Recurly, Salable and RevenueCat's REST API, and `@priemskiyyy/perk-http` for an endpoint of your own. All of them have a fixed subject per request. [Choose a provider](adapters.md) lists them, and [Writing an adapter](writing-an-adapter.md) covers the contract for anything else. Secret keys stay on the server.

## Server rendering with React

The React hooks read `unknown` and `idle` on the server, and in the render that hydrates the server HTML, whatever the Perk holds. Server HTML therefore never contains a user's access, and hydration never mismatches. The client starts its own Perk and renders access once the first snapshot is accepted.

Decisions that must happen during the server render, such as a redirect, a 403 or which page to send, read a per-request Perk before rendering, as `canExport` does above. Do not pass that decision to the client as its entitlement state: the client's Perk reads its own.
