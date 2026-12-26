import { parseResponse } from "hono/client";

import { api } from "src/page/api";
import { parseTold } from "src/page/parseTold";
import { isPersonId } from "src/people";
import type { PersonId } from "src/types/PersonId";

type Told = ReturnType<typeof parseTold>;

const KEY = "user";

const createSession = () => {
  const listeners = new Set<(told: Told) => void>();

  const now: { user: PersonId | null; news: EventSource | null } = {
    user: null,
    news: null,
  };

  const listen = (hear: (told: Told) => void) => {
    listeners.add(hear);

    return () => {
      listeners.delete(hear);
    };
  };

  const handleMessage = ({ data }: MessageEvent<string>) => {
    const told = parseTold(JSON.parse(data));

    listeners.forEach((hear) => hear(told));
  };

  const switchTo = async (user: string | null) => {
    if (user === now.user || user === null || !isPersonId(user)) {
      return;
    }

    if (user !== localStorage.getItem(KEY)) {
      await parseResponse(api.api.session[":user"].$post({ param: { user } }));
      localStorage.setItem(KEY, user);
    }

    now.news?.close();
    now.user = user;
    now.news = new EventSource("/api/news");
    now.news.addEventListener("message", handleMessage);
  };

  const end = () => {
    localStorage.removeItem(KEY);
    now.user = null;
  };

  return { switchTo, listen, end };
};

export const session = createSession();
