import { expect, test } from "vitest";

import { createOwnerKey } from "src/utils/internal/createOwnerKey";

test("the first kind has its id alone, and every other one its name in front", () => {
  expect(createOwnerKey({ type: "user", id: "ada" }, ["user", "team"])).toBe(
    "ada",
  );
  expect(createOwnerKey({ type: "team", id: "t1" }, ["user", "team"])).toBe(
    "team:t1",
  );
});

test.each(["", "a".repeat(296), "\0", "\uD800"])(
  "the id %j is none that a database can keep",
  (id) => {
    expect(() =>
      createOwnerKey({ type: "team", id }, ["user", "team"]),
    ).toThrow("The id of a team needs 1 to 300 characters");
  },
);

test("the longest id, and one that only looks like a team in a team", () => {
  const longest = "a".repeat(300);

  expect(createOwnerKey({ type: "user", id: longest }, ["user"])).toBe(longest);
  expect(
    createOwnerKey({ type: "team", id: "team:t1" }, ["user", "team"]),
  ).toBe("team:team:t1");
  expect(() =>
    createOwnerKey({ type: "user", id: "team:t1" }, ["user", "team"]),
  ).toThrow('cannot begin with "team:"');
});

test("a kind that nobody named is refused, and not taken for the first one", () => {
  expect(() =>
    createOwnerKey({ type: "team", id: "ada" }, ["user", "org"]),
  ).toThrow('"team" is no kind of owner here. There are: user, org.');
});
