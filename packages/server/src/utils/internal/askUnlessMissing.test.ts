import { expect, test } from "vitest";

import { askUnlessMissing } from "src/utils/internal/askUnlessMissing";

const fail = (error: unknown) =>
  askUnlessMissing(async () => {
    throw error;
  });

test.each([{ status: 404 }, { statusCode: 404 }, { http_status_code: 404 }])(
  "%o is nobody",
  async (error) => {
    expect(await fail(error)).toBeNull();
  },
);

test.each([{ status: 500 }, { message: "404" }, null, undefined, "404", 404])(
  "%o is no answer, so nobody loses their plan over it",
  async (error) => {
    await expect(fail(error)).rejects.toBe(error);
  },
);
