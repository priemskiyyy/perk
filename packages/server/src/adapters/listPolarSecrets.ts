const PREFIX = /^whsec_/;

const toBase64 = (text: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text)));

const isBase64 = (text: string) => {
  try {
    return atob(text).length > 0;
  } catch {
    return false;
  }
};

export const listPolarSecrets = (secrets: readonly string[]): string[] =>
  secrets.flatMap((secret) => {
    const original = `whsec_${toBase64(secret)}`;

    return isBase64(secret.replace(PREFIX, ""))
      ? [secret, original]
      : [original];
  });
