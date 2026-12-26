const STEP = 1_103_515_245;
const SIZE = 2_147_483_648;

export type Random = () => number;

export const createRandom = (seed: number): Random => {
  let state = seed * 2_654_435 + 1;

  return () => {
    state = (state * STEP + 12_345) % SIZE;

    return state / SIZE;
  };
};
