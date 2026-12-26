const reportUnhandledError = (error: unknown) => {
  queueMicrotask(() => {
    throw error;
  });
};

export const isolate = (run: () => void) => {
  try {
    const result: unknown = run();

    Promise.resolve(result).catch(reportUnhandledError);
  } catch (error) {
    reportUnhandledError(error);
  }
};
