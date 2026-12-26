import { expect, test } from "vitest";

import * as api from "src/index";

test("the package exposes the adapter factory, its memory, the check of an answer and nothing else", () => {
  expect(Object.keys(api).sort()).toEqual([
    "http",
    "parseSnapshot",
    "remembered",
  ]);
});
