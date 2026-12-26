import { READ_TIMEOUT } from "src/utils/constants/timeout";
import { createConfigurationError } from "src/utils/internal/createConfigurationError";

const readBody = async (response: Response) => {
  try {
    const body: unknown = await response.json();

    return body;
  } catch {
    return null;
  }
};

export const createShopRequest = ({
  name,
  apiKey,
  fetch,
}: {
  name: string;
  apiKey: string;
  fetch: typeof globalThis.fetch;
}) => {
  if (apiKey === "") {
    throw createConfigurationError(`${name} needs a nonempty apiKey.`);
  }

  return async (
    url: string,
    headers: Record<string, string>,
  ): Promise<{ status: number; body: unknown }> => {
    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(READ_TIMEOUT),
    });

    return { status: response.status, body: await readBody(response) };
  };
};
