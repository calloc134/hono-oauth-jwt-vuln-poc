import { useAuth0, type User } from "@auth0/auth0-react";

export function UserCard() {
  const { isAuthenticated, user } = useAuth0<User>();

  return (
    <section className="rounded-xl border border-gray-200 bg-white shadow-lg p-6 space-y-3">
      <div className="text-lg font-semibold text-gray-700">User</div>

      {isAuthenticated && user ? (
        <pre className="text-sm overflow-auto bg-gray-50 p-4 rounded-lg border border-gray-200">
          {JSON.stringify(
            {
              sub: user.sub ?? "(missing sub)",
              name: user.name ?? "(missing name)",
              email: user.email ?? "(missing email)",
            },
            null,
            2
          )}
        </pre>
      ) : (
        <div className="text-gray-500 text-base">Not authenticated</div>
      )}
    </section>
  );
}
