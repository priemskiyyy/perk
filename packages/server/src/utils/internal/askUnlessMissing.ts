const NOT_FOUND = 404;

const isMissing = (error: unknown) => {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  return [
    Reflect.get(error, "status"),
    Reflect.get(error, "statusCode"),
    Reflect.get(error, "http_status_code"),
  ].includes(NOT_FOUND);
};

export const askUnlessMissing = async <TAnswer>(
  ask: () => PromiseLike<TAnswer>,
): Promise<TAnswer | null> => {
  try {
    return await ask();
  } catch (error) {
    if (isMissing(error)) {
      return null;
    }

    throw error;
  }
};
