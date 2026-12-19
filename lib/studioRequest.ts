import { browserCredentials } from "./byok";
export async function studioRequest<Result>(body: object, signal?: AbortSignal): Promise<Result> {
  const auth=browserCredentials(signal);
  const response = await fetch("/api/workbench", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...auth.headers },
    body: JSON.stringify(body),
    signal:auth.signal
  });
  const data = await response.json();
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "request-failed");
  return data as Result;
}
