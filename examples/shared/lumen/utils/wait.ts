export const wait = (duration: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error("The request was aborted."));

      return;
    }

    const handleAbort = () => {
      clearTimeout(timer);
      reject(new Error("The request was aborted."));
    };

    const timer = setTimeout(() => {
      signal.removeEventListener("abort", handleAbort);
      resolve();
    }, duration);

    signal.addEventListener("abort", handleAbort, { once: true });
  });
