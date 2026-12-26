import { vi } from "vitest";

export const stubFetch = (
  answer: (asked: { path: string; search: URLSearchParams }) => Response,
) => {
  const asked: string[] = [];

  const fake: typeof fetch = async (input, init) => {
    const request = new Request(input, init);
    const { pathname, searchParams } = new URL(request.url);

    asked.push(`${request.method} ${pathname}`);

    return answer({ path: pathname, search: searchParams });
  };

  vi.stubGlobal("fetch", fake);

  return asked;
};
