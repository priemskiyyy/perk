export const createShopError = (name: string, status: number) =>
  new Error(`${name} answered with status ${status}, and not with a customer.`);
