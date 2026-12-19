export async function studioSettings<Result>(body?: object): Promise<Result> {
  const response = await fetch("/api/ai-settings", body
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" }
    : { cache: "no-store" });
  const data = await response.json();
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "settings-failed");
  return data as Result;
}
