export const formatCountdown = (at: number, now: number) => {
  const seconds = Math.ceil((at - now) / 1_000);

  if (seconds <= 0) {
    return "now";
  }

  return `in ${seconds} s`;
};
