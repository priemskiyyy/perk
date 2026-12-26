# @priemskiyyy/perk-kinde

Kinde's billing as [Perk](../../core)'s entitlement authority in your application: what the plans of the signed-in user and their organization open, with amounts. You pass in the functions of Kinde's library that you already use, so this package imports no SDK.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-kinde
```

Beside it stands the Kinde of your framework, such as `@kinde-oss/kinde-auth-react`, or `@kinde/js-utils` itself.

## Create a Perk

The session decides whose features they are, so create one Perk per user and organization, once somebody is signed in:

```tsx
import { useKindeAuth } from "@kinde-oss/kinde-auth-react";
import * as kindeUtils from "@kinde-oss/kinde-auth-react/utils";
import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { kinde } from "@priemskiyyy/perk-kinde";
import { PerkProvider } from "@priemskiyyy/perk-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

const createPerk = () =>
  new Perk({
    adapter: kinde({ sdk: kindeUtils }),
    schema: { sso: entitlement(), exports: limit() },
  });

export const Access = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated, user } = useKindeAuth();
  const [perk, setPerk] = useState<ReturnType<typeof createPerk> | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    const next = createPerk();

    next.start().catch(report);
    setPerk(next);

    return () => next.dispose();
  }, [isAuthenticated, user?.id]);

  return perk === null ? null : (
    <PerkProvider perk={perk}>{children}</PerkProvider>
  );
};
```

After `switchOrg` create a new Perk, too. One that is still there refuses the other organization with `IDENTITY_MISMATCH`, and shows nothing of either.

`perk.native` is what you passed in, and `perk.snapshot` is Kinde's answer, with the plans. The `native` of an entitlement or a limit is the list of its records, one per price.

## Keys

A key is the key of a feature in Kinde (`featureKey`), and not the name of its price, which is what Kinde's own `hasBillingEntitlements` compares.

## What it maps

| Perk        | Kinde                                                                                                            |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| `granted`   | the feature is on the list                                                                                       |
| `denied`    | it is not; Kinde's library joins all pages, and fails when one does not come                                     |
| `unknown`   | nobody is signed in, or the session is still loading; Kinde does not answer; the session changed during the read |
| a limit     | the highest `entitlementLimitMax` of the feature's prices; `unknown` when one of them names none                 |
| `recheckAt` | always `null`: the list names no end                                                                             |
| identity    | the user id, with the organization in the key                                                                    |
| `evidence`  | `network`, revalidated when the answer arrived, by Perk's clock                                                  |

Kinde's `hasBillingEntitlements` answers `false` when its request fails. This adapter reads the list instead, so an outage is `unknown`, and keeps what was known before.

A price without an upper end may come with a very high number, such as 2147483647. Perk passes the number on as it is, and never calls it unlimited.

Kinde reports no changes, so call `perk.refresh()` when somebody comes back from the pages where they change their plan. Its functions take no abort signal.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake, and once more over the real `@kinde/js-utils` 0.33.0 with a pretend server behind it. It has not run against Kinde from this repository.

Two things are inferred from Kinde's library, and not from its documentation: that somebody without a plan gets an empty list, and that several records of one feature are the prices of one amount.
