import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { tellStory } from "src/stories/tellStory.fixture";

const STORIES = 1_000;
const first = Number.parseInt(process.env["PERK_FIRST_STORY"] ?? "0", 10);

const count = Number.parseInt(process.env["PERK_STORIES"] ?? `${STORIES}`, 10);

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test(`${count} random stories with a provider that is late, fails or hangs, and Perk keeps every promise`, async () => {
  const found: string[] = [];

  for (let seed = first; seed < first + count; seed += 1) {
    const wrong = await tellStory(seed);

    if (wrong !== null) {
      found.push(`story ${seed}: ${wrong}`);
    }
  }

  expect(found).toEqual([]);
}, 600_000);
