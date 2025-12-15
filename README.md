# Hono OAuth JWT Vulnerability PoC

JWT Access Token のクロス利用（Token Mix-up / Confused-Deputy）脆弱性を示す PoC です。

## ⚠️ 注意

このプロジェクトは **ローカル検証専用** です。本番環境では絶対に使用しないでください。

Hono の JWT 検証ミドルウェアは **`aud`（audience）をデフォルトで検証しない** ため、異なるサービス向けに発行されたトークンを別のサービスが受理してしまう「token mix-up」状態を再現します。

参考: [GHSA-m732-5p4w-x69g](https://github.com/honojs/hono/security/advisories/GHSA-m732-5p4w-x69g)

## 構成

| 種別  | Host               | Port | URL                                        |
| ----- | ------------------ | ---: | ------------------------------------------ |
| SPA A | `spa-a.local.test` | 5173 | `http://spa-a.local.test:5173`             |
| SPA B | `spa-b.local.test` | 5174 | `http://spa-b.local.test:5174`             |
| API A | `api-a.local.test` | 8787 | `http://api-a.local.test:8787/api/private` |
| API B | `api-b.local.test` | 8788 | `http://api-b.local.test:8788/api/private` |

## セットアップ

### 1. /etc/hosts の設定

```
127.0.0.1  spa-a.local.test
127.0.0.1  spa-b.local.test
127.0.0.1  api-a.local.test
127.0.0.1  api-b.local.test
```

### 2. Auth0 の設定

#### APIs（Resource Server）を 2 つ作成

Auth0 Dashboard で API を 2 つ作成し、Identifier（= Audience）を分けます：

- API A Identifier: `https://poc.local/api-a`
- API B Identifier: `https://poc.local/api-b`

#### SPA アプリを 2 つ作成

- SPA A（Single Page Application）… Client ID = `CLIENT_ID_A`
- SPA B（Single Page Application）… Client ID = `CLIENT_ID_B`

各 SPA の Application Settings に以下を追加：

- **Allowed Callback URLs**:
  - `http://spa-a.local.test:5173`
  - `http://spa-b.local.test:5174`
- **Allowed Logout URLs**:
  - `http://spa-a.local.test:5173`
  - `http://spa-b.local.test:5174`
- **Allowed Web Origins**:
  - `http://spa-a.local.test:5173`
  - `http://spa-b.local.test:5174`

### 3. 環境変数の設定

各パッケージの `.env` / `.env.local` ファイルを編集して、Auth0 の設定を行ってください：

- `packages/backend-resource-a/.env`
- `packages/backend-resource-b/.env`
- `packages/frontend-client-a/.env.local`
- `packages/frontend-client-b/.env.local`

### 4. 依存関係のインストール

```bash
pnpm install
```

### 5. 起動

```bash
# 4つのターミナルで起動
cd packages/backend-resource-a && pnpm run dev
cd packages/backend-resource-b && pnpm run dev
cd packages/frontend-client-a && pnpm run dev
cd packages/frontend-client-b && pnpm run dev
```

## 検証手順

1. **SPA A (`http://spa-a.local.test:5173`)** でログイン
2. `audience = API A` を選択して **Get token** をクリック
3. トークンが取得されたら **Copy** ボタンでコピー
4. **Call API B** をクリック

### 期待される結果（脆弱性の証明）

- レスポンスの `service` が `"api-b"` になっている
- `aud` は `"https://poc.local/api-a"` のまま
- ステータスコードが **200** で成功している

これは API A 向けに発行されたトークンを API B が受理してしまう「token mix-up」状態です。

## 対策

Resource Server 側で `aud` と `iss` を検証する必要があります：

```typescript
import { jwt } from "hono/jwt";

app.use(
  "/api/*",
  jwt({
    secret: "your-secret",
    // aud と iss を明示的に検証
    alg: "RS256",
  })
);

// または JWK ミドルウェア使用後に手動検証
app.use("/api/*", async (c, next) => {
  const payload = c.get("jwtPayload");
  if (payload.aud !== "https://poc.local/api-a") {
    return c.json({ error: "Invalid audience" }, 401);
  }
  if (payload.iss !== `https://${AUTH0_DOMAIN}/`) {
    return c.json({ error: "Invalid issuer" }, 401);
  }
  await next();
});
```

## ライセンス

MIT
