import type { WebContext } from "src/types/internal/WebContext";
import { readSnapshot } from "src/utils/internal/readSnapshot";

const readName = (part: string) => {
  try {
    return decodeURIComponent(part);
  } catch {
    return null;
  }
};

export const createHandle = ({ perk, jobs, owners }: WebContext) => {
  const answerApp = async (request: Request, url: URL) => {
    if (request.method !== "GET") {
      return new Response(null, { status: 405, headers: { allow: "GET" } });
    }

    const who = await owners(request);

    if (who === null) {
      return new Response(null, { status: 401 });
    }

    const snapshot = await readSnapshot({
      perk,
      jobs,
      owners: who,
      mode: url.searchParams.get("mode"),
    });

    return Response.json(snapshot, {
      headers: { "cache-control": "no-store" },
    });
  };

  const answerShop = async (request: Request, part: string) => {
    const name = Object.keys(perk.options.adapters).find(
      (one) => one === readName(part),
    );

    return name === undefined ? null : (jobs[name]?.(request) ?? null);
  };

  return async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    const parts = url.pathname.split("/").filter((part) => part !== "");
    const last = parts.at(-1) ?? "";

    const response =
      parts.at(-2) === "webhooks" ? await answerShop(request, last) : null;

    if (response !== null) {
      return response;
    }

    return last === "entitlements"
      ? answerApp(request, url)
      : new Response(null, { status: 404 });
  };
};
