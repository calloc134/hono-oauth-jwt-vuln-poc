import { joinUrl } from "../lib/url";

export type PrivateMode = "vuln" | "secure";

export const PRIVATE_PATH: Record<PrivateMode, string> = {
  vuln: "/api/private/vuln",
  secure: "/api/private/secure",
};

export type ApiCallResult = {
  url: string;
  mode: PrivateMode;
  status: number | null;
  body: unknown;
  error?: string;
};

const tryParseJson = (text: string): unknown => {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
};

export async function callPrivateApi(params: {
  base: string;
  mode: PrivateMode;
  token: string;
}): Promise<ApiCallResult> {
  const url = joinUrl(params.base, PRIVATE_PATH[params.mode]);

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${params.token}` },
  });

  const text = await res.text();
  return {
    url,
    mode: params.mode,
    status: res.status,
    body: tryParseJson(text),
  };
}
