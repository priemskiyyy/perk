export const toPromise = <TResult>(
  run: () => TResult | PromiseLike<TResult>,
): Promise<TResult> =>
  new Promise((resolve) => {
    resolve(run());
  });
