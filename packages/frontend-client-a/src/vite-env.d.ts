/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_NAME: string;
  readonly VITE_DEFAULT_AUD: "API_A" | "API_B";
  readonly VITE_AUTH0_DOMAIN: string;
  readonly VITE_AUTH0_CLIENT_ID: string;
  readonly VITE_AUTH0_AUD_API_A: string;
  readonly VITE_AUTH0_AUD_API_B: string;
  readonly VITE_API_A_BASE: string;
  readonly VITE_API_B_BASE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
