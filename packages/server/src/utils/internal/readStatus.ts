export const readStatus = <TState>(
  shop: string,
  states: { readonly [status: string]: TState },
  status: string,
): TState => {
  const found = Object.entries(states).find(([known]) => known === status);

  if (found === undefined) {
    throw new Error(
      `${shop} says "${status}" about a purchase, and Perk does not know that word. Nothing changes for this customer until it does.`,
    );
  }

  const [, state] = found;

  return state;
};
