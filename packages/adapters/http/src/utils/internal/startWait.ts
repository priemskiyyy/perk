const LONGEST_TIMER = 2 ** 31 - 1;

export const startWait = (
  time: number,
): { over: Promise<null>; stop: () => void } => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const over = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), Math.min(time, LONGEST_TIMER));
  });

  return { over, stop: () => clearTimeout(timer) };
};
