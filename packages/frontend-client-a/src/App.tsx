import { useAuth0 } from "@auth0/auth0-react";
import { useMemo, useState } from "react";

function base64UrlToUtf8(input: string): string {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  return decodeURIComponent(
    Array.from(atob(base64 + pad))
      .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
      .join("")
  );
}

function decodeJwt(
  token: string
): { header: unknown; payload: unknown } | null {
  try {
    const [h, p] = token.split(".");
    if (!h || !p) return null;
    return {
      header: JSON.parse(base64UrlToUtf8(h)),
      payload: JSON.parse(base64UrlToUtf8(p)),
    };
  } catch {
    return null;
  }
}

type PrivateMode = "vuln" | "secure";

const PRIVATE_PATH: Record<PrivateMode, string> = {
  vuln: "/api/private/vuln",
  secure: "/api/private/secure",
};

const joinUrl = (base: string, path: string) =>
  `${base.replace(/\/+$/, "")}${path}`;

export default function App() {
  const {
    isLoading,
    error,
    isAuthenticated,
    user,
    loginWithRedirect,
    logout,
    getAccessTokenSilently,
    getAccessTokenWithPopup,
  } = useAuth0();

  const APP_NAME = import.meta.env.VITE_APP_NAME ?? "SPA A";
  const API_A_BASE = import.meta.env.VITE_API_A_BASE;
  const API_B_BASE = import.meta.env.VITE_API_B_BASE;

  // aud は VITE_DEFAULT_AUD のみを使用（選択機能なし）
  const audience = import.meta.env.VITE_DEFAULT_AUD as string | undefined;

  const [fetchedToken, setFetchedToken] = useState("");
  const [overrideToken, setOverrideToken] = useState("");
  const [useOverride, setUseOverride] = useState(false);

  const [busyToken, setBusyToken] = useState(false);
  const [busyCall, setBusyCall] = useState(false);

  const [status, setStatus] = useState<number | null>(null);
  const [result, setResult] = useState<unknown>(null);
  const [message, setMessage] = useState<string | null>(null);

  const effectiveToken = (useOverride ? overrideToken : fetchedToken).trim();
  const decoded = useMemo(() => decodeJwt(effectiveToken), [effectiveToken]);

  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setMessage("copied to clipboard");
    setTimeout(() => setMessage(null), 1200);
  };

  const fetchToken = async () => {
    if (!isAuthenticated) {
      setMessage("先にログインしてください");
      return;
    }
    if (!audience) {
      setMessage(
        "VITE_DEFAULT_AUD が未設定です（audience文字列を設定してください）"
      );
      return;
    }

    setBusyToken(true);
    setMessage(null);
    try {
      // audience は VITE_DEFAULT_AUD 固定で AT(JWT) を取得
      const t = await getAccessTokenSilently({
        authorizationParams: { audience },
      });
      setFetchedToken(t);
    } catch {
      // silentが失敗する環境向けの簡易フォールバック（popup）
      const t = await getAccessTokenWithPopup({
        authorizationParams: { audience },
      });
      if (t) setFetchedToken(t);
    } finally {
      setBusyToken(false);
    }
  };

  const callApi = async (base: string, mode: PrivateMode) => {
    const token = effectiveToken;
    if (!token) {
      setMessage("token が空です（取得 or 貼り付けしてください）");
      return;
    }

    const url = joinUrl(base, PRIVATE_PATH[mode]);

    setBusyCall(true);
    setStatus(null);
    setResult(null);
    setMessage(null);
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStatus(res.status);
      const text = await res.text();
      let body: unknown = text;
      try {
        body = JSON.parse(text);
      } catch {
        setResult(text);
      }

      // どのAPI/どのパスを叩いたか分かるように結果に混ぜる
      setResult({ url, mode, body });
    } catch (e: unknown) {
      setMessage(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyCall(false);
    }
  };

  if (isLoading)
    return <div className="p-8 text-gray-700 text-lg">Loading...</div>;
  if (error)
    return <div className="p-8 text-red-600 text-lg">{error.message}</div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 text-gray-900">
      <div className="mx-auto max-w-6xl p-8 space-y-8">
        <header className="flex items-center justify-between bg-white rounded-xl shadow-lg p-6">
          <h1 className="text-3xl font-bold text-indigo-600">{APP_NAME}</h1>
          <div className="flex gap-3">
            {!isAuthenticated ? (
              <button
                className="px-5 py-3 text-base rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-md font-medium"
                onClick={() => {
                  if (!audience) {
                    setMessage(
                      "VITE_DEFAULT_AUD が未設定です（audience文字列を設定してください）"
                    );
                    return;
                  }
                  loginWithRedirect({
                    authorizationParams: { audience },
                  });
                }}
              >
                Log in
              </button>
            ) : (
              <button
                className="px-5 py-3 text-base rounded-lg bg-gray-200 text-gray-700 hover:bg-gray-300 transition-colors shadow-md font-medium"
                onClick={() =>
                  logout({ logoutParams: { returnTo: window.location.origin } })
                }
              >
                Log out
              </button>
            )}
          </div>
        </header>

        {message && (
          <div className="rounded-xl border-2 border-indigo-200 bg-indigo-50 px-5 py-4 text-base text-indigo-800 shadow-sm">
            {message}
          </div>
        )}

        <section className="rounded-xl border border-gray-200 bg-white shadow-lg p-6 space-y-3">
          <div className="text-lg font-semibold text-gray-700">User</div>
          {isAuthenticated && user ? (
            <pre className="text-sm overflow-auto bg-gray-50 p-4 rounded-lg border border-gray-200">
              {JSON.stringify(
                { sub: user.sub, name: user.name, email: user.email },
                null,
                2
              )}
            </pre>
          ) : (
            <div className="text-gray-500 text-base">Not authenticated</div>
          )}
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white shadow-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-lg font-semibold text-gray-700">
                Access Token
              </div>
              <button
                className="px-4 py-2.5 text-base rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-md font-medium"
                onClick={fetchToken}
                disabled={busyToken || !isAuthenticated}
              >
                {busyToken ? "Fetching..." : "Get token"}
              </button>
            </div>

            <div className="text-sm text-gray-600 break-all">
              audience (VITE_DEFAULT_AUD):{" "}
              <span className="text-gray-900 font-medium">
                {audience ?? "(not set)"}
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600 font-medium">
                  Fetched token (read-only)
                </div>
                <button
                  className="text-sm px-3 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 disabled:opacity-50 transition-colors font-medium"
                  onClick={() => copy(fetchedToken)}
                  disabled={!fetchedToken}
                >
                  Copy
                </button>
              </div>
              <textarea
                className="w-full h-32 bg-gray-50 border-2 border-gray-200 rounded-lg p-3 text-sm font-mono focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                readOnly
                value={fetchedToken}
              />
            </div>

            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm text-gray-700 font-medium">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded accent-indigo-600"
                  checked={useOverride}
                  onChange={(e) => setUseOverride(e.target.checked)}
                />
                Use override token（貼り付けた token を送信）
              </label>

              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600 font-medium">
                  Override token (editable)
                </div>
                <div className="flex gap-2">
                  <button
                    className="text-sm px-3 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 disabled:opacity-50 transition-colors font-medium"
                    onClick={() => copy(overrideToken)}
                    disabled={!overrideToken.trim()}
                  >
                    Copy
                  </button>
                  <button
                    className="text-sm px-3 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 transition-colors font-medium"
                    onClick={() => setOverrideToken("")}
                  >
                    Clear
                  </button>
                </div>
              </div>

              <textarea
                className="w-full h-32 bg-gray-50 border-2 border-gray-200 rounded-lg p-3 text-sm font-mono focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                value={overrideToken}
                onChange={(e) => setOverrideToken(e.target.value)}
                placeholder="ここに別audienceのATを貼り付けて差し替え"
              />
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white shadow-lg p-6 space-y-4">
            <div className="text-lg font-semibold text-gray-700">
              Decoded JWT (header/payload)
            </div>
            {!effectiveToken ? (
              <div className="text-base text-gray-500">token がありません</div>
            ) : !decoded ? (
              <div className="text-base text-amber-600 font-medium">
                JWT形式として decode できません
              </div>
            ) : (
              <div className="grid gap-4">
                <div>
                  <div className="text-sm text-gray-600 mb-2 font-medium">
                    header
                  </div>
                  <pre className="text-sm overflow-auto bg-gray-50 p-4 rounded-lg border border-gray-200">
                    {JSON.stringify(decoded.header, null, 2)}
                  </pre>
                </div>
                <div>
                  <div className="text-sm text-gray-600 mb-2 font-medium">
                    payload
                  </div>
                  <pre className="text-sm overflow-auto bg-gray-50 p-4 rounded-lg border border-gray-200">
                    {JSON.stringify(decoded.payload, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white shadow-lg p-6 space-y-4">
          <div className="flex gap-3 flex-wrap">
            <button
              className="px-5 py-3 text-base rounded-lg bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-50 transition-colors shadow-md font-medium"
              onClick={() => callApi(API_A_BASE, "vuln")}
              disabled={busyCall}
            >
              Call API A (vuln)
            </button>

            <button
              className="px-5 py-3 text-base rounded-lg bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-50 transition-colors shadow-md font-medium"
              onClick={() => callApi(API_B_BASE, "vuln")}
              disabled={busyCall}
            >
              Call API B (vuln)
            </button>

            <button
              className="px-5 py-3 text-base rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-md font-medium"
              onClick={() => callApi(API_A_BASE, "secure")}
              disabled={busyCall}
            >
              Call API A (secure)
            </button>
            <button
              className="px-5 py-3 text-base rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-md font-medium"
              onClick={() => callApi(API_B_BASE, "secure")}
              disabled={busyCall}
            >
              Call API B (secure)
            </button>
          </div>

          <div className="text-sm text-gray-600">
            effective token source:{" "}
            <span className="font-medium text-gray-900">
              {useOverride ? "override" : "fetched"}
            </span>
          </div>

          <div className="text-sm text-gray-600">
            status:{" "}
            <span className="font-semibold text-gray-900">{status ?? "-"}</span>
          </div>

          <pre className="text-sm overflow-auto bg-gray-50 p-4 rounded-lg border border-gray-200">
            {result ? JSON.stringify(result, null, 2) : "no result"}
          </pre>
        </section>
      </div>
    </div>
  );
}
