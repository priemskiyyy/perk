import { expect, test } from "vitest";

import { live } from "src/lives/live.fixture";

const LIVES = 40;
const first = Number.parseInt(process.env["PERK_FIRST_LIFE"] ?? "0", 10);
const count = Number.parseInt(process.env["PERK_LIVES"] ?? `${LIVES}`, 10);

test(`${count} random lives at every pair of shops, and nobody is wrong for long`, async () => {
  const found: string[] = [];

  for (let seed = first; seed < first + count; seed += 1) {
    const wrong = await live(seed);

    if (wrong !== null) {
      found.push(`life ${seed}: ${wrong}`);
    }
  }

  expect(found).toEqual([]);
}, 600_000);
