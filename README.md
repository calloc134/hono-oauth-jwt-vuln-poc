# Hono OAuth JWT Vulnerability PoC

JWT Access Token のクロス利用（Token Mix-up / Confused-Deputy）脆弱性を示す PoC です。

詳細は以下をご覧ください。
https://zenn.dev/articles/oauth-cross-api-vuln-attack

## ⚠️ 注意

Hono の JWT 検証ミドルウェアは **`aud`（audience）をデフォルトで検証しない** ため、異なるサービス向けに発行されたトークンを別のサービスが受理してしまう「token mix-up」状態を再現します。

参考: [GHSA-m732-5p4w-x69g](https://github.com/honojs/hono/security/advisories/GHSA-m732-5p4w-x69g)

## 構成

| 種別  | URL                                                       |
| ----- | --------------------------------------------------------- |
| SPA A | https://frontend-client-a.calloc134personal.workers.dev/  |
| API A | https://backend-resource-a.calloc134personal.workers.dev/ |
| SPA B | https://frontend-client-b.calloc134personal.workers.dev/  |
| API B | https://backend-resource-b.calloc134personal.workers.dev/ |

## 検証手順

1. **SPA A (`https://frontend-client-a.calloc134personal.workers.dev/`)** にアクセス
2. 右上のボタンで **Log in** し、認証を完了
3. 画面中央のボタンで **Get token** をクリックし、API A 向けのアクセストークンを取得
4. **Call API A (vuln)** と **Call API A (secure)** の両方をクリックし、API A へのアクセスを確認
5. **Call API B (vuln)** をクリックし、API B へのアクセスを試みる

- レスポンスが 200 で成功することを確認
- `url` フィールドが API B の URL になっていることを確認

6. 同様に **Call API B (secure)** をクリックし、API B へのアクセスを試みる

- ステータスコードが 500 で失敗することを確認

### 期待される結果（脆弱性の証明）

- レスポンスの `url` フィールドが `https://backend-resource-b.calloc134personal.workers.dev/` になっている
- ステータスコードが **200** で成功している

これは API A 向けに発行されたトークンを API B が受理してしまう「token mix-up」状態です。

## 対策

リソースサーバに当たる バックエンド API 側で `aud` と `iss` を検証する必要があります。

```typescript
jwk({
  jwks_uri: `https://${auth0Domain}/.well-known/jwks.json`,
  verification: {
    aud,
    iss,
  },
});
```

## ライセンス

MIT
