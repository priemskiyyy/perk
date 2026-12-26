export type Deferred<TValue> = {
  promise: Promise<TValue>;
  resolve: (value: TValue | PromiseLike<TValue>) => void;
  reject: (reason: unknown) => void;
};

export const createDeferred = <TValue = void>(): Deferred<TValue> => {
  let resolve: (value: TValue | PromiseLike<TValue>) => void = () => {};

  let reject: (reason: unknown) => void = () => {};

  const promise = new Promise<TValue>((fulfil, fail) => {
    resolve = fulfil;
    reject = fail;
  });

  promise.catch(() => {});

  return { promise, resolve, reject };
};
