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

type AudienceKey = "API_A" | "API_B";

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

  const APP_NAME = import.meta.env.VITE_APP_NAME ?? "SPA B";
  const AUD_API_A = import.meta.env.VITE_AUTH0_AUD_API_A;
  const AUD_API_B = import.meta.env.VITE_AUTH0_AUD_API_B;
  const API_A_BASE = import.meta.env.VITE_API_A_BASE;
  const API_B_BASE = import.meta.env.VITE_API_B_BASE;
  const DEFAULT_AUD: AudienceKey =
    (import.meta.env.VITE_DEFAULT_AUD as AudienceKey) ?? "API_B";

  const [audKey, setAudKey] = useState<AudienceKey>(DEFAULT_AUD);
  const [fetchedToken, setFetchedToken] = useState("");
  const [overrideToken, setOverrideToken] = useState("");
  const [useOverride, setUseOverride] = useState(false);

  const [busyToken, setBusyToken] = useState(false);
  const [busyCall, setBusyCall] = useState(false);

  const [status, setStatus] = useState<number | null>(null);
  const [result, setResult] = useState<unknown>(null);
  const [message, setMessage] = useState<string | null>(null);

  const audience = audKey === "API_A" ? AUD_API_A : AUD_API_B;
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
    setBusyToken(true);
    setMessage(null);
    try {
      // audience指定で、そのAPI向けのAT(JWT)を取得する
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

  if (isLoading) return <div className="p-6 text-slate-200">Loading...</div>;
  if (error) return <div className="p-6 text-red-300">{error.message}</div>;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-5xl p-6 space-y-6">
        <header className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">{APP_NAME}</h1>
          <div className="flex gap-2">
            {!isAuthenticated ? (
              <button
                className="px-3 py-2 rounded bg-indigo-600 hover:bg-indigo-500"
                onClick={() =>
                  loginWithRedirect({
                    authorizationParams: { audience },
                  })
                }
              >
                Log in
              </button>
            ) : (
              <button
                className="px-3 py-2 rounded bg-slate-800 hover:bg-slate-700"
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
          <div className="rounded border border-slate-800 bg-slate-900 px-3 py-2 text-sm">
            {message}
          </div>
        )}

        <section className="rounded border border-slate-800 bg-slate-900 p-4 space-y-2">
          <div className="text-sm text-slate-300">User</div>
          {isAuthenticated && user ? (
            <pre className="text-xs overflow-auto bg-slate-950/60 p-3 rounded">
              {JSON.stringify(
                { sub: user.sub, name: user.name, email: user.email },
                null,
                2
              )}
            </pre>
          ) : (
            <div className="text-slate-400 text-sm">Not authenticated</div>
          )}
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded border border-slate-800 bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm text-slate-300">Access Token</div>
              <div className="flex items-center gap-2">
                <select
                  className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-sm"
                  value={audKey}
                  onChange={(e) => setAudKey(e.target.value as AudienceKey)}
                >
                  <option value="API_A">audience = API A</option>
                  <option value="API_B">audience = API B</option>
                </select>

                <button
                  className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50"
                  onClick={fetchToken}
                  disabled={busyToken || !isAuthenticated}
                >
                  {busyToken ? "Fetching..." : "Get token"}
                </button>
              </div>
            </div>

            <div className="text-xs text-slate-400 break-all">
              selected audience:{" "}
              <span className="text-slate-200">{audience}</span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs text-slate-400">
                  Fetched token (read-only)
                </div>
                <button
                  className="text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-50"
                  onClick={() => copy(fetchedToken)}
                  disabled={!fetchedToken}
                >
                  Copy
                </button>
              </div>
              <textarea
                className="w-full h-28 bg-slate-950 border border-slate-700 rounded p-2 text-xs font-mono"
                readOnly
                value={fetchedToken}
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={useOverride}
                  onChange={(e) => setUseOverride(e.target.checked)}
                />
                Use override token（貼り付けた token を送信）
              </label>

              <div className="flex items-center justify-between">
                <div className="text-xs text-slate-400">
                  Override token (editable)
                </div>
                <div className="flex gap-2">
                  <button
                    className="text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-50"
                    onClick={() => copy(overrideToken)}
                    disabled={!overrideToken.trim()}
                  >
                    Copy
                  </button>
                  <button
                    className="text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700"
                    onClick={() => setOverrideToken("")}
                  >
                    Clear
                  </button>
                </div>
              </div>

              <textarea
                className="w-full h-28 bg-slate-950 border border-slate-700 rounded p-2 text-xs font-mono"
                value={overrideToken}
                onChange={(e) => setOverrideToken(e.target.value)}
                placeholder="ここに別audienceのATを貼り付けて差し替え"
              />
            </div>
          </div>

          <div className="rounded border border-slate-800 bg-slate-900 p-4 space-y-3">
            <div className="text-sm text-slate-300">
              Decoded JWT (header/payload)
            </div>
            {!effectiveToken ? (
              <div className="text-sm text-slate-400">token がありません</div>
            ) : !decoded ? (
              <div className="text-sm text-amber-300">
                JWT形式として decode できません
              </div>
            ) : (
              <div className="grid gap-3">
                <div>
                  <div className="text-xs text-slate-400 mb-1">header</div>
                  <pre className="text-xs overflow-auto bg-slate-950/60 p-3 rounded">
                    {JSON.stringify(decoded.header, null, 2)}
                  </pre>
                </div>
                <div>
                  <div className="text-xs text-slate-400 mb-1">payload</div>
                  <pre className="text-xs overflow-auto bg-slate-950/60 p-3 rounded">
                    {JSON.stringify(decoded.payload, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="rounded border border-slate-800 bg-slate-900 p-4 space-y-3">
          <div className="flex gap-2 flex-wrap">
            <button
              className="px-3 py-2 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-50"
              onClick={() => callApi(API_A_BASE, "vuln")}
              disabled={busyCall}
            >
              Call API A (vuln)
            </button>

            <button
              className="px-3 py-2 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-50"
              onClick={() => callApi(API_B_BASE, "vuln")}
              disabled={busyCall}
            >
              Call API B (vuln)
            </button>

            <button
              className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50"
              onClick={() => callApi(API_A_BASE, "secure")}
              disabled={busyCall}
            >
              Call API A (secure)
            </button>
            <button
              className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50"
              onClick={() => callApi(API_B_BASE, "secure")}
              disabled={busyCall}
            >
              Call API B (secure)
            </button>
          </div>

          <div className="text-xs text-slate-400">
            effective token source: {useOverride ? "override" : "fetched"}
          </div>

          <div className="text-xs text-slate-400">
            status: <span className="text-slate-200">{status ?? "-"}</span>
          </div>

          <pre className="text-xs overflow-auto bg-slate-950/60 p-3 rounded">
            {result ? JSON.stringify(result, null, 2) : "no result"}
          </pre>
        </section>
      </div>
    </div>
  );
}
