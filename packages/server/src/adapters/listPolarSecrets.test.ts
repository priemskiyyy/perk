import { expect, test } from "vitest";

import { listPolarSecrets } from "src/adapters/listPolarSecrets";

test("a secret that is no base64 behind its prefix is only taken as it stands", () => {
  expect(listPolarSecrets(["whsec_c2VjcmV0"])).toEqual([
    "whsec_c2VjcmV0",
    `whsec_${btoa("whsec_c2VjcmV0")}`,
  ]);
  expect(listPolarSecrets(["polar_whs_1", "whsec_"])).toEqual([
    `whsec_${btoa("polar_whs_1")}`,
    `whsec_${btoa("whsec_")}`,
  ]);
});
