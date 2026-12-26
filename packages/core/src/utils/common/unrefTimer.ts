export const unrefTimer = (timer: ReturnType<typeof setTimeout>) => {
  if (typeof timer.unref === "function") {
    timer.unref();
  }
};
