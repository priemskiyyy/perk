import type { SchematicCheck } from "src/types/SchematicCheck";

export type FakeCheck = SchematicCheck & { reason: string };

export const API_KEY = "api_fake";

export const createCheck = (
  flag: string,
  check: Partial<FakeCheck> = {},
): FakeCheck => ({
  flag,
  flag_id: `flag_${flag}`,
  value: true,
  reason: "Matched a rule",
  ...check,
});

export const createBody = (flags: readonly unknown[]) => ({
  data: { flags, credit_spend_policies: [] },
  params: {},
});

const readUser = (body: string) => {
  const { user }: { user?: { id?: string } } = JSON.parse(body);

  return user?.id ?? "";
};

export const fakeSchematicApi = (
  users: Readonly<Record<string, readonly FakeCheck[]>> = {},
) => {
  const requests: { url: string; headers: Headers; body: string }[] = [];
  const listeners = new Set<() => void>();

  const state: { answer: (() => Response | Promise<Response>) | null } = {
    answer: null,
  };

  const fakeFetch: typeof fetch = async (input, init) => {
    const request = new Request(input, init);
    const { url, method, headers, signal } = request;
    const body = await request.text();

    requests.push({ url, headers, body });

    if (signal.aborted) {
      throw new DOMException("Given up.", "AbortError");
    }

    if (state.answer !== null) {
      return state.answer();
    }

    if (
      method !== "POST" ||
      headers.get("x-schematic-api-key") !== API_KEY ||
      !headers.get("content-type")?.startsWith("application/json")
    ) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    return Response.json(createBody(users[readUser(body)] ?? []));
  };

  return {
    state,
    requests,
    fetch: fakeFetch,
    listeners,
    watch: (invalidate: () => void) => {
      listeners.add(invalidate);

      return () => {
        listeners.delete(invalidate);
      };
    },
    push: () => {
      for (const listener of listeners) {
        listener();
      }
    },
  };
};
