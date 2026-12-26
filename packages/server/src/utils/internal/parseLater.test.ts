import { expect, test } from "vitest";

import { parseLater } from "src/utils/internal/parseLater";

test.each([null, "ada", {}, { source: "web" }, { source: 5, owner: "ada" }])(
  "a later look at %j is an error, and no look at nobody",
  (input) => {
    expect(() => parseLater(input)).toThrow(
      "This version of perk-server cannot read a look that was saved.",
    );
  },
);

test.each([
  [{}, "again"],
  [{ kind: "waiting" }, "waiting"],
  [{ kind: "newcomer" }, "newcomer"],
  [{ kind: "first" }, "again"],
])("a look that was saved with %j is read as %s", (more, kind) => {
  expect(parseLater({ source: "web", owner: "ada", ...more, x: 1 })).toEqual({
    source: "web",
    owner: "ada",
    kind,
  });
});
