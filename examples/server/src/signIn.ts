import { getCookie } from "hono/cookie";
import { defineMiddleware } from "hono/handler";

import { isPersonId } from "src/people";
import type { PersonId } from "src/types/PersonId";

export type Env = { Variables: { user: PersonId } };

export const signIn = defineMiddleware<Env>(async (context, next) => {
  const user = getCookie(context, "user");

  if (user === undefined || !isPersonId(user)) {
    return context.json({ code: "SIGNED_OUT" }, 401);
  }

  context.set("user", user);

  return next();
});
