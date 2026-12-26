import type { PartOrder } from "@priemskiyyy/relay";

const LOOKS_PER_MINUTE = 60;

const createRoundLook = (
  source: string,
  { owner, minute }: { owner: string; minute: number },
): PartOrder => ({
  job: "later",
  input: { source, owner },
  key: `round:${source}:${owner}`,
  until: "started",
  lane: "",
  in: `${minute}m`,
});

export async function* listRound(
  source: string,
  owners: AsyncIterable<string>,
): AsyncGenerator<PartOrder[]> {
  let minute = 0;
  let orders: PartOrder[] = [];

  for await (const owner of owners) {
    orders.push(createRoundLook(source, { owner, minute }));

    if (orders.length === LOOKS_PER_MINUTE) {
      yield orders;

      minute += 1;
      orders = [];
    }
  }

  yield orders;
}
