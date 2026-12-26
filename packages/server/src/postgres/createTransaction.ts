import type { Driver } from "src/types/Driver";

export const createTransaction =
  <TTransaction>(
    begin: (
      run: (transaction: TTransaction) => Promise<void>,
    ) => PromiseLike<unknown>,
  ): Driver<TTransaction>["transaction"] =>
  (run) =>
    new Promise((resolve, reject) => {
      let settle = () => {
        reject(new Error("The transaction ended before its work was done."));
      };

      begin(async (transaction) => {
        const value = await run(transaction);

        settle = () => resolve(value);
      }).then(() => settle(), reject);
    });
