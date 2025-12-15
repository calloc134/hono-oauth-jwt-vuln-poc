import { useAuth0 } from "@auth0/auth0-react";
import toast from "react-hot-toast";

export function HeaderBar(props: { appName: string; audience?: string }) {
  const { isAuthenticated, loginWithRedirect, logout } = useAuth0();

  return (
    <header className="flex items-center justify-between bg-white rounded-xl shadow-lg p-6">
      <h1 className="text-3xl font-bold text-indigo-600">{props.appName}</h1>

      <div className="flex gap-3">
        {!isAuthenticated ? (
          <button
            className="px-5 py-3 text-base rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-md font-medium"
            onClick={() => {
              if (!props.audience) {
                toast.error(
                  "VITE_DEFAULT_AUD が未設定です（audience文字列を設定してください）"
                );
                return;
              }
              loginWithRedirect({
                authorizationParams: { audience: props.audience },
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
  );
}
