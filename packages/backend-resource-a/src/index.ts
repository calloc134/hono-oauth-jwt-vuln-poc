import "dotenv/config";
import { Hono, type MiddlewareHandler } from "hono";
import { cors } from "hono/cors";
import { jwk } from "hono/jwk";
import { serve } from "@hono/node-server";
import type { JwtVariables } from "hono/jwt";

const must = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Missing env: ${k}`);
  return v;
};

const SERVICE_NAME = process.env.SERVICE_NAME ?? "api-a";
const PORT = Number(process.env.PORT ?? "8787");

const AUTH0_DOMAIN = must("AUTH0_DOMAIN"); // 例: xxxx.us.auth0.com
const AUTH0_AUDIENCE = must("AUTH0_AUDIENCE"); // 例: https://your-api-identifier/
const AUTH0_ISSUER = process.env.AUTH0_ISSUER ?? `https://${AUTH0_DOMAIN}/`; // Auth0 は末尾 "/" が付くことが多い

const CORS_ORIGINS = must("CORS_ORIGINS")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

type Variables = JwtVariables;

const app = new Hono<{ Variables: Variables }>();

app.use(
  "/api/*",
  cors({
    origin: CORS_ORIGINS,
    allowMethods: ["GET", "OPTIONS"],
    allowHeaders: ["Authorization", "Content-Type"],
  })
);

app.onError((err, c) => {
  console.error(err);
  return c.json({ message: "Internal Server Error" }, 500);
});

// public は JWT 不要
app.get("/api/public", (c) => c.json({ service: SERVICE_NAME, ok: true }));

/**
 * (1) 脆弱パス: 署名は jwk() が検証するが、iss/aud は検証しない
 *  - PoC / 学習用に限定してください（本番に置かない）
 */
app.get(
  "/api/private/vuln",
  jwk({
    jwks_uri: `https://${AUTH0_DOMAIN}/.well-known/jwks.json`,
  }),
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
  jwk({
    jwks_uri: `https://${AUTH0_DOMAIN}/.well-known/jwks.json`,
    verification: {
      aud: AUTH0_AUDIENCE,
      iss: AUTH0_ISSUER,
    },
  }),
  (c) => {
    const payload = c.get("jwtPayload");
    return c.json({
      status: "success",
      mode: "secure",
      sub: payload?.sub ?? null,
    });
  }
);

serve({ fetch: app.fetch, port: PORT });
console.log(`[${SERVICE_NAME}] listening on port ${PORT}`);
