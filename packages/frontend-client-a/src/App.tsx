import { useAuth0 } from "@auth0/auth0-react";
import { useMemo, useReducer } from "react";
import { Toaster } from "react-hot-toast";
import { ApiCallCard } from "./components/ApiCallCard";
import { DecodedJwtCard } from "./components/DecodedJwtCard";
import { HeaderBar } from "./components/HeaderBar";
import { TokenCard } from "./components/TokenCard";
import { UserCard } from "./components/UserCard";
import { appReducer, initialAppState } from "./state/appReducer";

export default function App() {
  const { isLoading, error } = useAuth0();

  const APP_NAME = import.meta.env.VITE_APP_NAME ?? "SPA A";
  const API_A_BASE = import.meta.env.VITE_API_A_BASE as string | undefined;
  const API_B_BASE = import.meta.env.VITE_API_B_BASE as string | undefined;
  const audience = import.meta.env.VITE_DEFAULT_AUD as string | undefined;

  const [state, dispatch] = useReducer(appReducer, initialAppState);

  const effectiveToken = useMemo(() => {
    const raw = state.useOverride ? state.overrideToken : state.fetchedToken;
    return raw.trim();
  }, [state.fetchedToken, state.overrideToken, state.useOverride]);

  const tokenSourceLabel = state.useOverride ? "override" : "fetched";

  if (isLoading) {
    return <div className="p-8 text-gray-700 text-lg">Loading...</div>;
  }
  if (error) {
    return <div className="p-8 text-red-600 text-lg">{error.message}</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 text-gray-900">
      <Toaster position="top-center" />

      <div className="mx-auto max-w-6xl p-8 space-y-8">
        <HeaderBar appName={APP_NAME} audience={audience} />

        <UserCard />

        <section className="grid gap-6 md:grid-cols-2">
          <TokenCard audience={audience} state={state} dispatch={dispatch} />
          <DecodedJwtCard token={effectiveToken} />
        </section>

        <ApiCallCard
          apiABase={API_A_BASE}
          apiBBase={API_B_BASE}
          effectiveToken={effectiveToken}
          tokenSourceLabel={tokenSourceLabel}
          state={state}
          dispatch={dispatch}
        />
      </div>
    </div>
  );
}
