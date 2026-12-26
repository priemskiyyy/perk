import { hono } from "@priemskiyyy/perk-server/hono";
import type { Owners } from "@priemskiyyy/perk-server/hono";
import { Hono } from "hono";
import type { Context } from "hono";
import { setCookie } from "hono/cookie";
import { streamSSE } from "hono/streaming";

import { createCheckout } from "src/createCheckout";
import { isPersonId, PEOPLE } from "src/people";
import { signIn } from "src/signIn";
import type { Env } from "src/signIn";
import type { LumenPerk } from "src/types/LumenPerk";
import type { LumenRelay } from "src/types/LumenRelay";
import type { News } from "src/types/News";
import type { PersonId } from "src/types/PersonId";

const A_YEAR = 365 * 24 * 60 * 60;

const listOwners = (user: PersonId) =>
  [
    { type: "user", id: user },
    { type: "team", id: PEOPLE[user].team },
  ] satisfies Owners<"user" | "team">;

export const createApi = <TTransaction>({
  perk,
  relay,
  news,
}: {
  perk: LumenPerk<TTransaction>;
  relay: LumenRelay<TTransaction>;
  news: News;
}) => {
  const albums = new Map<string, number>();
  const countAlbums = (user: string) => albums.get(user) ?? 0;

  const { need, routes } = hono({
    perk,
    jobs: relay.jobs.perk,
    owners: (context: Context<Env>) => listOwners(context.get("user")),
  });

  return new Hono<Env>()
    .use("/perk/entitlements", signIn)
    .route("/perk", routes)
    .post(
      "/api/albums",
      signIn,
      need("albums", { used: (context) => countAlbums(context.get("user")) }),
      (context) => {
        const user = context.get("user");
        const count = countAlbums(user) + 1;

        albums.set(user, count);

        return context.json({ count }, 201);
      },
    )
    .get("/api/albums", signIn, (context) =>
      context.json({ count: countAlbums(context.get("user")) }),
    )
    .post("/api/exports", signIn, need("hdExport"), (context) =>
      context.json({ width: 6_000 }),
    )
    .post("/api/checkout/:plan{pro|studio}", signIn, async (context) => {
      const { plan } = context.req.param();
      const id = context.get("user");

      return context.json(
        await createCheckout(perk, {
          owner: { type: "user", id },
          plan: plan === "studio" ? "studio" : "pro",
        }),
      );
    })
    .post("/api/session/:user", (context) => {
      const user = context.req.param("user");

      if (!isPersonId(user)) {
        return context.json({ code: "NOBODY" }, 404);
      }

      setCookie(context, "user", user, {
        httpOnly: true,
        sameSite: "Lax",
        maxAge: A_YEAR,
      });

      return context.json({ user, name: PEOPLE[user].name });
    })
    .get("/api/news", signIn, (context) => {
      const user = context.get("user");

      return streamSSE(context, async (stream) => {
        const stop = news.listen(listOwners(user), ({ plan, kind }) => {
          stream
            .writeSSE({ data: JSON.stringify({ plan, kind }) })
            .catch(() => stream.abort());
        });

        await new Promise<void>((resolve) => {
          stream.onAbort(resolve);
        });

        stop();
      });
    });
};
