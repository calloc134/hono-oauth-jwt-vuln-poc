import type { ApiCallResult } from "../services/privateApi";

export type AppState = {
  fetchedToken: string;
  overrideToken: string;
  useOverride: boolean;

  // Suspense用（promiseをstateに保持してuse()で読む）
  tokenPromise: Promise<string | null> | null;
  apiPromise: Promise<ApiCallResult> | null;
};

export type AppAction =
  | { type: "token/fetchRequested"; promise: Promise<string | null> }
  | { type: "token/fetchSettled" }
  | { type: "token/setFetched"; token: string }
  | { type: "token/setOverride"; token: string }
  | { type: "token/setUseOverride"; useOverride: boolean }
  | { type: "token/clearOverride" }
  | { type: "api/callRequested"; promise: Promise<ApiCallResult> }
  | { type: "api/clear" };

export const initialAppState: AppState = {
  fetchedToken: "",
  overrideToken: "",
  useOverride: false,
  tokenPromise: null,
  apiPromise: null,
};

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "token/fetchRequested":
      return { ...state, tokenPromise: action.promise };
    case "token/fetchSettled":
      return { ...state, tokenPromise: null };

    case "token/setFetched":
      return { ...state, fetchedToken: action.token };

    case "token/setOverride":
      return { ...state, overrideToken: action.token };

    case "token/clearOverride":
      return { ...state, overrideToken: "" };

    case "token/setUseOverride":
      return { ...state, useOverride: action.useOverride };

    case "api/callRequested":
      return { ...state, apiPromise: action.promise };

    case "api/clear":
      return { ...state, apiPromise: null };

    default:
      return state;
  }
}
