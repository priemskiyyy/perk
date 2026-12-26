const THIS_MACHINE =
  /^(?:localhost|[\w.-]+\.localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0|\[::1?\])$/;

export const isThisMachine = (address: string): boolean => {
  if (!URL.canParse(address)) {
    return false;
  }

  const { protocol, hostname } = new URL(address);

  return /^https?:$/.test(protocol) && THIS_MACHINE.test(hostname);
};
