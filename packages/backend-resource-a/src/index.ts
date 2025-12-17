import { Hono } from "hono";
import { cors } from "hono/cors";
import { jwk } from "hono/jwk";
import type { JwtVariables } from "hono/jwt";

type Bindings = {
  SERVICE_NAME?: string;
  AUTH0_DOMAIN?: string;
  AUTH0_AUDIENCE?: string;
  AUTH0_ISSUER?: string;
  CORS_ORIGINS?: string;
};

type Variables = JwtVariables;

const must = (env: Bindings, k: keyof Bindings): string => {
  const v = env[k];
  if (!v) throw new Error(`Missing env: ${String(k)}`);
  return v;
};

const normalizeDomain = (domain: string) =>
  domain.replace(/^https?:\/\//, "").replace(/\/+$/, "");

const ensureTrailingSlash = (url: string) =>
  url.endsWith("/") ? url : `${url}/`;

const parseCsv = (raw: string) =>
  raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// CORS: env を使うのでリクエスト毎に cors() を作る
app.use("/api/*", async (c, next) => {
  const origins = parseCsv(must(c.env, "CORS_ORIGINS"));

  const corsMiddleware = cors({
    origin: origins,
    allowMethods: ["GET", "OPTIONS"],
    allowHeaders: ["Authorization", "Content-Type"],
  });

  return corsMiddleware(c, next);
});

app.onError((err, c) => {
  console.error(err);
  return c.json({ message: "Internal Server Error" }, 500);
});

// public は JWT 不要
app.get("/api/public", (c) => {
  const service = c.env.SERVICE_NAME ?? "api-a";
  return c.json({ service, ok: true });
});

/**
 * (1) 脆弱パス: 署名は jwk() が検証するが、iss/aud は検証しない
 *  - PoC / 学習用に限定してください（本番に置かない）
 */
app.get(
  "/api/private/vuln",
  async (c, next) => {
    const auth0Domain = normalizeDomain(must(c.env, "AUTH0_DOMAIN"));

    const jwkMiddleware = jwk({
      jwks_uri: `https://${auth0Domain}/.well-known/jwks.json`,
    });

    return jwkMiddleware(c, next);
  },
  (c) => {
    const payload = c.get("jwtPayload");
    return c.json({
      status: "success",
      mode: "vuln",
      sub: payload?.sub ?? null,
    });
  }
);

/**
 * (2) 適切パス: iss/aud も検証する
 */
app.get(
  "/api/private/secure",
  async (c, next) => {
    const auth0Domain = normalizeDomain(must(c.env, "AUTH0_DOMAIN"));
    const aud = must(c.env, "AUTH0_AUDIENCE");
    const iss = ensureTrailingSlash(
      c.env.AUTH0_ISSUER ?? `https://${auth0Domain}/`
    );

    const jwkMiddleware = jwk({
      jwks_uri: `https://${auth0Domain}/.well-known/jwks.json`,
      verification: {
        aud,
        iss,
      },
    });

    return jwkMiddleware(c, next);
  },
  (c) => {
    const payload = c.get("jwtPayload");
    return c.json({
      status: "success",
      mode: "secure",
      sub: payload?.sub ?? null,
    });
  }
);

export default app;
