import { expect, test } from "vitest";

import { PerkError } from "src/utils/PerkError";

test("an error says that it is Perk's, and has a cause only when there is one", () => {
  const cause = new Error("offline");
  const failed = new PerkError({ code: "READ_FAILED", message: "No.", cause });
  const refused = new PerkError({ code: "DISPOSED", message: "No." });

  expect(`${failed}`).toBe("PerkError: No.");
  expect(failed.cause).toBe(cause);
  expect("cause" in refused).toBe(false);
});
