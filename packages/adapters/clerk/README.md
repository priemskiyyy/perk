# @priemskiyyy/perk-clerk

Clerk Billing as [Perk](../../core)'s entitlement authority in your application. You pass in the Clerk that it loaded, so this package imports no SDK.

Clerk writes the features of a plan into the session token. This adapter reads them there, so there is no request of its own, and nothing to keep in sync.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-clerk
```

Beside it stands the Clerk of your framework, such as `@clerk/react` or `@clerk/expo`.

## Create a Perk

The session decides whose features they are, so create one Perk per user and organization:

```tsx
import { useAuth, useClerk } from "@clerk/react";
import { entitlement, Perk } from "@priemskiyyy/perk";
import { clerk } from "@priemskiyyy/perk-clerk";
import { PerkProvider } from "@priemskiyyy/perk-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

type Sdk = ReturnType<typeof useClerk>;

const createPerk = (sdk: Sdk) =>
  new Perk({
    adapter: clerk({ sdk }),
    schema: { exports: entitlement(), sso: entitlement({ key: "org:sso" }) },
  });

export const Access = ({ children }: { children: ReactNode }) => {
  const { userId, orgId } = useAuth();
  const sdk = useClerk();
  const [perk, setPerk] = useState<ReturnType<typeof createPerk> | null>(null);

  useEffect(() => {
    const next = createPerk(sdk);

    next.start().catch(report);
    setPerk(next);

    return () => next.dispose();
  }, [sdk, userId, orgId]);

  return perk === null ? null : (
    <PerkProvider perk={perk}>{children}</PerkProvider>
  );
};
```

`perk.native` is Clerk, `perk.snapshot` is the claims of the token, and an entitlement's `native` is the feature with who brings it: `{ slug, user, organization }`.

## Keys

A key is the slug of a feature. As in Clerk's own `has()`, it counts when the user's plan or the plan of the active organization has it. `user:exports` asks only for the user's plan, and `org:exports` only for the organization's. Any other prefix fails `start()`.

## What it maps

| Perk                     | Clerk                                                                                                                                                                            |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `granted`                | the token's `fea` claim lists the feature, for the scope that is asked                                                                                                           |
| `denied`                 | the token names a plan (`pla`) and not this feature, or nobody is signed in                                                                                                      |
| `unknown`                | the token has neither `pla` nor `fea`, so Billing is not on; it is older than version 2; the session is `pending`, so not through yet; or Clerk goes from one session to another |
| `native`                 | the feature, or `null`                                                                                                                                                           |
| `recheckAt`              | when the token is over, about a minute after it was made                                                                                                                         |
| identity                 | the user id, with the organization in the key                                                                                                                                    |
| `evidence.source`        | `network` after a refresh, `cache` while Clerk still gives that same token, and `unknown` otherwise                                                                              |
| `evidence.issuedAt`      | when Clerk made the token (`iat`)                                                                                                                                                |
| `evidence.revalidatedAt` | when the refresh that brought this token arrived                                                                                                                                 |
| `evidence.integrity`     | `unverified`: an application cannot check the signature. Your server has to                                                                                                      |

`has()` says `false` when a claim is missing. This adapter says `unknown` instead, so nobody sees a paywall because Billing was not switched on.

## Identity

`perk.identity()` rejects with `UNSUPPORTED`: whoever signs in at Clerk is who they are. When the user or the organization changes under the same Perk, the next read fails with `IDENTITY_MISMATCH`, and everything becomes `unknown` instead of showing the access of somebody else. A new Perk, as above, is the way on.

## Updates and refresh

Every change that Clerk tells its listeners asks Perk to read again, and so does the end of each token. That takes no request while Clerk holds a newer one. After a checkout, `perk.refresh()` asks Clerk for a new token.

Until Clerk has loaded, `start()` fails with `READ_FAILED`, everything is `unknown`, and Perk reads again by itself once it has. While somebody signs out or switches, Clerk has no session for a moment, and everything is `unknown` in that moment, too.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake of Clerk, whose tokens Clerk's own parser reads alike. Its structural types are typechecked against `@clerk/shared` 4.55.0. Loading late, a refresh and a sign-out, also one that fails, were tried by hand with `@clerk/clerk-js` 6.50.6 itself, whose API was played by a script. It also ran by hand in Chromium with a development instance of Clerk on 2026-12-31: `unknown` with Billing off, `denied` once it was on, where the token of a user without a subscription names the free plan, and `granted` after the feature was added to that plan. A paid plan and organizations were not tried there.
