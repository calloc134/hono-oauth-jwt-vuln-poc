# Backend Resource A (API A)

JWT Access Token のクロス利用脆弱性を示す PoC 用の Resource Server です。

## ⚠️ 注意

このサーバーは **意図的に `aud`/`iss` を検証しない** 脆弱な実装になっています。
本番環境では絶対に使用しないでください。

## セットアップ

### 1. 環境変数の設定

`.env` ファイルを編集して、Auth0 の設定を行ってください：

```env
SERVICE_NAME=api-a
PORT=8787
AUTH0_DOMAIN=YOUR_TENANT.us.auth0.com
CORS_ORIGINS=http://spa-a.local.test:5173,http://spa-b.local.test:5174
```

### 2. /etc/hosts の設定

```
127.0.0.1  api-a.local.test
```

### 3. 起動

```bash
pnpm install
pnpm run dev
```

サーバーは `http://api-a.local.test:8787` で起動します。

## エンドポイント

- `GET /api/public` - 認証不要
- `GET /api/private` - JWT Access Token 必須（`Authorization: Bearer <token>`）
