import { useMemo } from "react";
import { decodeJwt } from "../lib/jwt";

export function DecodedJwtCard(props: { token: string }) {
  const decoded = useMemo(() => decodeJwt(props.token.trim()), [props.token]);

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-lg p-6 space-y-4">
      <div className="text-lg font-semibold text-gray-700">
        Decoded JWT (header/payload)
      </div>

      {!props.token.trim() ? (
        <div className="text-base text-gray-500">token がありません</div>
      ) : !decoded ? (
        <div className="text-base text-amber-600 font-medium">
          JWT形式として decode できません
        </div>
      ) : (
        <div className="grid gap-4">
          <div>
            <div className="text-sm text-gray-600 mb-2 font-medium">header</div>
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
  );
}
