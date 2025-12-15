import type { Dispatch } from "react";
import { Suspense, use, useRef, useTransition } from "react";
import toast from "react-hot-toast";
import type { AppAction, AppState } from "../state/appReducer";
import {
  callPrivateApi,
  type ApiCallResult,
  type PrivateMode,
} from "../services/privateApi";
import { joinUrl } from "../lib/url";
import { PRIVATE_PATH } from "../services/privateApi";

function ApiResultView(props: { apiPromise: Promise<ApiCallResult> | null }) {
  const result = props.apiPromise ? use(props.apiPromise) : null;

  return (
    <>
      <div className="text-sm text-gray-600">
        status:{" "}
        <span className="font-semibold text-gray-900">
          {result?.status ?? "-"}
        </span>
      </div>

      <pre className="text-sm overflow-auto bg-gray-50 p-4 rounded-lg border border-gray-200">
        {result ? JSON.stringify(result, null, 2) : "no result"}
      </pre>
    </>
  );
}

export function ApiCallCard(props: {
  apiABase?: string;
  apiBBase?: string;
  effectiveToken: string;
  tokenSourceLabel: "override" | "fetched";
  state: AppState;
  dispatch: Dispatch<AppAction>;
}) {
  const [isPending, startTransition] = useTransition();
  const inFlightRef = useRef(false);

  const callApi = (base: string | undefined, mode: PrivateMode) => {
    const token = props.effectiveToken.trim();
    if (!token) {
      toast.error("token が空です（取得 or 貼り付けしてください）");
      return;
    }
    if (!base) {
      toast.error("API base が未設定です（VITE_API_A_BASE / VITE_API_B_BASE）");
      return;
    }
    if (inFlightRef.current) return;

    inFlightRef.current = true;

    const url = joinUrl(base, PRIVATE_PATH[mode]);

    // use()で読むpromiseはrejectさせない（useをtry/catchできないため）
    const safePromise: Promise<ApiCallResult> = callPrivateApi({
      base,
      mode,
      token,
    })
      .catch((e: unknown) => {
        const msg = e instanceof Error ? e.message : String(e);
        toast.error(msg);
        return { url, mode, status: null, body: null, error: msg };
      })
      .finally(() => {
        inFlightRef.current = false;
      });

    // startTransitionで「既に見えている結果」をfallbackに置き換えない
    startTransition(() => {
      props.dispatch({ type: "api/callRequested", promise: safePromise });
    });
  };

  return (
    <section className="rounded-xl border border-gray-200 bg-white shadow-lg p-6 space-y-4">
      <div className="flex gap-3 flex-wrap">
        <button
          className="px-5 py-3 text-base rounded-lg bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-50 transition-colors shadow-md font-medium"
          onClick={() => callApi(props.apiABase, "vuln")}
          disabled={isPending || !props.apiABase}
        >
          Call API A (vuln)
        </button>

        <button
          className="px-5 py-3 text-base rounded-lg bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-50 transition-colors shadow-md font-medium"
          onClick={() => callApi(props.apiBBase, "vuln")}
          disabled={isPending || !props.apiBBase}
        >
          Call API B (vuln)
        </button>

        <button
          className="px-5 py-3 text-base rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-md font-medium"
          onClick={() => callApi(props.apiABase, "secure")}
          disabled={isPending || !props.apiABase}
        >
          Call API A (secure)
        </button>

        <button
          className="px-5 py-3 text-base rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-md font-medium"
          onClick={() => callApi(props.apiBBase, "secure")}
          disabled={isPending || !props.apiBBase}
        >
          Call API B (secure)
        </button>
      </div>

      <div className="text-sm text-gray-600">
        effective token source:{" "}
        <span className="font-medium text-gray-900">
          {props.tokenSourceLabel}
        </span>
        {isPending ? (
          <span className="ml-2 text-gray-500">(updating...)</span>
        ) : null}
      </div>

      {/* データ取得コンポーネントだけSuspenseで囲む */}
      <Suspense fallback={null}>
        <ApiResultView apiPromise={props.state.apiPromise} />
      </Suspense>
    </section>
  );
}
