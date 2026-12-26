---
description: "Perk over your own backend, from the endpoint to a start without internet: what it answers, signed-out visitors, sign-in and sign-out, a checkout, the last answer, and tests of your components."
---

# Your own backend

Your backend knows who paid, and your app has to show it. `@priemskiyyy/perk-http` reads one endpoint of yours through your own client. This page goes from that endpoint to an app that somebody opens without internet, and still has what they paid for.

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-react @priemskiyyy/perk-http
```

People pay at Stripe, Polar, RevenueCat or in more than one place? [`perk-server`](purchases.md) is that backend, with the webhooks and this endpoint, at `/perk/entitlements`. Read on at [step 2](#_2-the-perk) then, with that address. Only for visitors who are signed out you answer yourself, in front of it, as below.

## 1. What your backend answers

One route, such as `GET /api/entitlements`. The cookie or the token of the request says about whom:

```json
{
  "identity": { "id": "alice", "key": "alice" },
  "entitlements": {
    "premium": { "access": "granted", "recheckAt": 1790208000000 },
    "max_notes": { "access": "granted", "limit": 3 }
  }
}
```

A name that you leave out is `denied`, because the answer is about everything they have. `recheckAt` is when it may change by itself, such as the end of a period: Perk asks again then.

Somebody who is signed out is a subject, too, so answer for them. A 401 is only for a session that has expired:

```json
{
  "identity": { "id": null, "key": "anonymous" },
  "entitlements": { "max_notes": { "access": "granted", "limit": 1 } }
}
```

Send `cache-control: no-store`, so no cache on the way keeps the answer of somebody else. [The table of all fields](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/http#the-response) is in the README of the package.

## 2. The Perk

Your client makes the request, and `parseSnapshot` checks what came back. It says which field is wrong, and gives the answer its type:

```ts
// src/readEntitlements.ts
import { PerkError } from "@priemskiyyy/perk";
import { parseSnapshot } from "@priemskiyyy/perk-http";
import type { HttpRequest } from "@priemskiyyy/perk-http";

export const readEntitlements = async ({ mode, signal }: HttpRequest) => {
  const response = await fetch(`/api/entitlements?mode=${mode}`, { signal });

  if (response.status === 401) {
    throw new PerkError({
      code: "READ_FAILED",
      message: "The session is over.",
    });
  }

  if (!response.ok) {
    throw new Error(`The backend answered ${response.status}.`);
  }

  return parseSnapshot(await response.json());
};
```

`mode` is `refresh` right after a purchase, so that your backend can ask the shop instead of its own table. It may ignore it.

The two errors differ for a reason. A 401 is an answer: the session is over. A 500, or no answer at all, says nothing about anybody, so the last answer may still count. That is the next file:

```ts
// src/perk.ts
import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { http, remembered } from "@priemskiyyy/perk-http";
import { readEntitlements } from "./readEntitlements";

export const perk = new Perk({
  schema: {
    premium: entitlement(),
    notes: limit({ key: "max_notes" }),
  },
  adapter: http({
    identify: () => {},
    request: remembered({
      request: readEntitlements,
      storage: {
        read: () => localStorage.getItem("perk"),
        write: (text) => localStorage.setItem("perk", text),
      },
    }),
    watch: (invalidate) => {
      window.addEventListener("focus", invalidate);
      window.addEventListener("online", invalidate);

      return () => {
        window.removeEventListener("focus", invalidate);
        window.removeEventListener("online", invalidate);
      };
    },
  }),
});

declare module "@priemskiyyy/perk-react" {
  interface Register {
    perk: typeof perk;
  }
}
```

`watch` asks again when somebody comes back to the tab, or the internet does. A message over a socket fits there, too.

## 3. Who is signed in

Your sign-in stays yours. Do it first, and then tell Perk who it is:

```ts
// src/session.ts
import { perk } from "./perk";

const KEY = "user";

export const getUser = () => localStorage.getItem(KEY);

export const signIn = async (id: string) => {
  await post("/api/session", { user: id });
  localStorage.setItem(KEY, id);
  await perk.identity(id);
  await perk.refresh();
};

export const signOut = async () => {
  await post("/api/session/end", {});
  localStorage.removeItem(KEY);
  await perk.identity(null);
};

const post = async (path: string, body: object) => {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`${path} answered ${response.status}.`);
  }
};
```

The refresh is for whoever signs in again after their session ended. Perk knows them already, so `perk.identity()` alone would ask nothing.

Start with whoever the device remembers:

```ts
// src/main.tsx
perk.start({ identity: getUser() }).catch(console.error);
```

Render under the provider, and read by name:

```tsx
<PerkProvider perk={perk}>
  <Notes />
</PerkProvider>;

const premium = useEntitlement("premium"); // "granted", "denied" or "unknown"
const notes = useLimit("notes"); // 3, "unlimited" or "unknown"
```

[React](react.md) has the rest, and so do the bindings for Vue, Solid and Svelte.

From the moment you call `perk.identity()` everything is `unknown`, until your backend has answered about the new user. Alice's plan never shows for Bob.

**`identify` is empty here, because the sign-in has happened already.** It says that switching is allowed, and the answer that follows has to prove the user. You can put the sign-in itself there instead, `identify: (id) => session.switchTo(id)`. Then let it throw when your backend refuses, and return early for the user who is signed in already, without a request: `start` calls it before anything else, and without internet it would fail, and lock out somebody who paid.

## 4. After they paid

A webhook tells your backend, and nobody tells the open app. When your checkout comes back, ask:

```ts
await perk.refresh();
```

It never answers from memory, and it rejects when nobody can be asked. If the webhook of the payment may come later than your customer, answer `unknown` until then, and the app says "one moment" and not "please pay".

## 5. Without internet

| What happens                              | What the app shows                                                |
| ----------------------------------------- | ----------------------------------------------------------------- |
| The backend is down while the app is open | what it knew                                                      |
| A new start without internet              | the last answer, and `status.evidence.source` is `cache`          |
| The request hangs, as in a tunnel         | the last answer after 8 seconds                                   |
| What they paid for ended in the meantime  | `unknown`: nobody can say here whether it was renewed             |
| Never opened on this device before        | `unknown`                                                         |
| A new start after the session is over     | `unknown`. Go to your sign-in where your client sees the 401      |
| Somebody else signed in on this device    | `unknown` until the backend has answered. Never the plan of Alice |

Try it: open the app, stop your backend, and load the page again.

## 6. Tests of your components

`createTestPerk` takes this very Perk, and puts a mock where your backend is. You say who may what by your own names:

```tsx
import { createTestPerk } from "@priemskiyyy/perk/mock";
import { PerkProvider } from "@priemskiyyy/perk-react";
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Notes } from "./Notes";
import { perk as app } from "./perk";

test("three of three is the end", async () => {
  const { perk } = createTestPerk(app, { notes: 3 });

  await perk.start({ identity: "bob" });
  render(
    <PerkProvider perk={perk}>
      <Notes used={3} />
    </PerkProvider>,
  );

  expect(screen.getByRole("button", { name: "Add a note" })).toHaveProperty(
    "disabled",
    true,
  );
});
```

[Testing](testing.md) has the rest: a loading state, a read that fails, a user who switches.

## 7. The backend decides, too

What the app shows is for people, and no lock: anybody can change a page in their own browser. Check the plan on the server before you create the note, and refuse with a 402. `need()` of [`perk-server`](purchases.md) does that in front of a route.
