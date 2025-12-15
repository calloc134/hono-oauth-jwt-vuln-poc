import "dotenv/config";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { jwk } from "hono/jwk";
import { serve } from "@hono/node-server";
import type { JwtVariables } from "hono/jwt";

const must = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Missing env: ${k}`);
  return v;
};

const SERVICE_NAME = process.env.SERVICE_NAME ?? "api-b";
const PORT = Number(process.env.PORT ?? "8788");
const AUTH0_DOMAIN = must("AUTH0_DOMAIN"); // 例: xxxx.us.auth0.com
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

app.use(
  "/api/*",
  jwk({
    jwks_uri: `https://${AUTH0_DOMAIN}/.well-known/jwks.json`,
  })
);

app.onError((err, c) => {
  console.error(err); // stdoutに寄せたいなら console.log(err)
  return c.json({ message: "Internal Server Error" }, 500);
});

// NOTE: PoCのため、意図的に `aud` / `iss` を検証しません。

app.get("/api/private", (c) => {
  const p = c.get("jwtPayload") as Record<string, unknown> | undefined;
  return c.json({
    service: SERVICE_NAME,
    ok: true,
    sub: p?.sub,
    aud: p?.aud,
    iss: p?.iss,
    azp: p?.azp ?? p?.client_id,
    scope: p?.scope,
    raw: p,
  });
});

app.get("/api/public", (c) => c.json({ service: SERVICE_NAME, ok: true }));

serve({ fetch: app.fetch, port: PORT });
console.log(`[${SERVICE_NAME}] listening on port ${PORT}`);
