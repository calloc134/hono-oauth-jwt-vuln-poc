export type DecodedJwt = { header: unknown; payload: unknown };

function base64UrlToUtf8(input: string): string {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  return decodeURIComponent(
    Array.from(atob(base64 + pad))
      .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
      .join("")
  );
}

export function decodeJwt(token: string): DecodedJwt | null {
  try {
    const [h, p] = token.split(".");
    if (!h || !p) return null;
    return {
      header: JSON.parse(base64UrlToUtf8(h)) as unknown,
      payload: JSON.parse(base64UrlToUtf8(p)) as unknown,
    };
  } catch {
    return null;
  }
}
