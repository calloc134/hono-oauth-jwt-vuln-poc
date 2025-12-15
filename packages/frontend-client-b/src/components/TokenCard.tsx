import { useAuth0 } from "@auth0/auth0-react";
import type { Dispatch } from "react";
import { Suspense, use, useEffect, useTransition } from "react";
import toast from "react-hot-toast";
import type { AppAction, AppState } from "../state/appReducer";

function TokenPromiseCommit(props: {
  tokenPromise: Promise<string | null>;
  dispatch: Dispatch<AppAction>;
}) {
  const token = use(props.tokenPromise);

  useEffect(() => {
    if (token) props.dispatch({ type: "token/setFetched", token });
    props.dispatch({ type: "token/fetchSettled" });
  }, [token, props]);

  return null;
}

export function TokenCard(props: {
  audience?: string;
  state: AppState;
  dispatch: Dispatch<AppAction>;
}) {
  const { isAuthenticated, getAccessTokenSilently, getAccessTokenWithPopup } =
    useAuth0();

  const [isPending, startTransition] = useTransition();

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("copied to clipboard", { id: "clipboard" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
  };

  const fetchToken = () => {
    if (!isAuthenticated) {
      toast.error("先にログインしてください");
      return;
    }
    if (!props.audience) {
      toast.error(
        "VITE_DEFAULT_AUD が未設定です（audience文字列を設定してください）"
      );
      return;
    }

    const tokenPromise: Promise<string | null> = (async () => {
      try {
        return await getAccessTokenSilently({
          authorizationParams: { audience: props.audience },
        });
      } catch {
        const t = await getAccessTokenWithPopup({
          authorizationParams: { audience: props.audience },
        });
        if (!t) throw new Error("Popup was closed or blocked.");
        return t;
      }
    })().catch((e: unknown) => {
      // 要件: fetchToken の例外は toast で出す
      toast.error(e instanceof Error ? e.message : String(e));
      return null;
    });

    startTransition(() => {
      props.dispatch({ type: "token/fetchRequested", promise: tokenPromise });
    });
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-lg p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-lg font-semibold text-gray-700">Access Token</div>

        <button
          className="px-4 py-2.5 text-base rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-md font-medium"
          onClick={fetchToken}
          disabled={!isAuthenticated || isPending}
        >
          {isPending ? "Fetching..." : "Get token"}
        </button>
      </div>

      <div className="text-sm text-gray-600 break-all">
        audience (VITE_DEFAULT_AUD):{" "}
        <span className="text-gray-900 font-medium">
          {props.audience ?? "(not set)"}
        </span>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600 font-medium">
            Fetched token (read-only)
          </div>
          <button
            className="text-sm px-3 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 disabled:opacity-50 transition-colors font-medium"
            onClick={() => copy(props.state.fetchedToken)}
            disabled={!props.state.fetchedToken}
          >
            Copy
          </button>
        </div>

        <textarea
          className="w-full h-32 bg-gray-50 border-2 border-gray-200 rounded-lg p-3 text-sm font-mono focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
          readOnly
          value={props.state.fetchedToken}
        />
      </div>

      <div className="space-y-3">
        <label className="flex items-center gap-2 text-sm text-gray-700 font-medium">
          <input
            type="checkbox"
            className="w-4 h-4 rounded accent-indigo-600"
            checked={props.state.useOverride}
            onChange={(e) =>
              props.dispatch({
                type: "token/setUseOverride",
                useOverride: e.target.checked,
              })
            }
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
              onClick={() => copy(props.state.overrideToken)}
              disabled={!props.state.overrideToken.trim()}
            >
              Copy
            </button>
            <button
              className="text-sm px-3 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 transition-colors font-medium"
              onClick={() => props.dispatch({ type: "token/clearOverride" })}
            >
              Clear
            </button>
          </div>
        </div>

        <textarea
          className="w-full h-32 bg-gray-50 border-2 border-gray-200 rounded-lg p-3 text-sm font-mono focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
          value={props.state.overrideToken}
          onChange={(e) =>
            props.dispatch({ type: "token/setOverride", token: e.target.value })
          }
          placeholder="ここに別audienceのATを貼り付けて差し替え"
        />
      </div>

      {/* データ取得コンポーネントだけSuspenseで囲む */}
      <Suspense fallback={null}>
        {props.state.tokenPromise && (
          <TokenPromiseCommit
            tokenPromise={props.state.tokenPromise}
            dispatch={props.dispatch}
          />
        )}
      </Suspense>
    </div>
  );
}
