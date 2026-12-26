import type { ShopState } from "src/types/ShopState";

export type Life = {
  state: ShopState | "refunded";
  start: Date;
  end: Date | null;
};

export type FakeShop<TClient> = {
  client: TClient;
  lives: Map<string, Life>;
  answers: Map<string, Life | null>;
  isDown: boolean;
  asked: number;
};

export const FAR = new Date("2099-01-01");

export const createFakeShop = <TClient>(
  createClient: (find: (id: string) => Life | undefined) => TClient,
): FakeShop<TClient> => {
  const lives = new Map<string, Life>();

  const shop: FakeShop<TClient> = {
    lives,
    answers: new Map(),
    isDown: false,
    asked: 0,
    client: createClient((id) => {
      shop.asked += 1;

      if (shop.isDown) {
        throw new Error("503");
      }

      const life = lives.get(id);

      shop.answers.set(id, life ?? null);

      return life;
    }),
  };

  return shop;
};

export const createFakeFetch =
  (answer: (request: Request) => Response): typeof fetch =>
  async (input, init) => {
    try {
      return answer(new Request(input, init));
    } catch {
      return new Response("", { status: 503 });
    }
  };
