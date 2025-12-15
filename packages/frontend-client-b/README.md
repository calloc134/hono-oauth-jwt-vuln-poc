# Frontend Client B (SPA B)

JWT Access Token のクロス利用脆弱性を示す PoC 用の SPA クライアントです。

## セットアップ

### 1. 環境変数の設定

`.env.local` ファイルを編集して、Auth0 の設定を行ってください：

```env
VITE_APP_NAME=SPA B
VITE_DEFAULT_AUD=API_B

VITE_AUTH0_DOMAIN=YOUR_TENANT.us.auth0.com
VITE_AUTH0_CLIENT_ID=CLIENT_ID_FOR_SPA_B

VITE_AUTH0_AUD_API_A=https://poc.local/api-a
VITE_AUTH0_AUD_API_B=https://poc.local/api-b

VITE_API_A_BASE=http://api-a.local.test:8787
VITE_API_B_BASE=http://api-b.local.test:8788
```

### 2. /etc/hosts の設定

```
127.0.0.1  spa-b.local.test
```

### 3. 起動

```bash
pnpm install
pnpm run dev
```

ブラウザで `http://spa-b.local.test:5174` を開いてください。

## 機能

- Auth0 ログイン/ログアウト
- 選択した audience でアクセストークンを取得
- JWT のデコード表示
- API A / API B の呼び出し
- トークンのオーバーライド（他の audience のトークンを貼り付けて検証可能）
