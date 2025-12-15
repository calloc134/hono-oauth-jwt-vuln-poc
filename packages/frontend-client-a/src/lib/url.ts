export const joinUrl = (base: string, path: string) =>
  `${base.replace(/\/+$/, "")}${path}`;
