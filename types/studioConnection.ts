export type StudioProvider = "custom" | "local" | "server" | "deepseek" | "openai";
export type DirectProvider = Exclude<StudioProvider, "local" | "server">;

export interface ConnectionProfile {
  baseUrl?: string;
  model: string;
  visionModel: string;
  storedKey: boolean;
  environmentKey: boolean;
}

export interface UsageRecord {
  provider: string;
  model: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  reported: number;
}

export interface StudioConnectionInfo {
  verified?: { text:boolean; vision:boolean; json:boolean; reason?:string };
  calls?: {model:string;task:string;elapsedMs:number;input:number|null;output:number|null;cached:boolean;status:string}[];
  active: StudioProvider;
  effectiveProvider: string;
  textModel: string;
  visionModel: string;
  profiles: Record<DirectProvider, ConnectionProfile>;
  server: { provider: string; textModel: string; visionModel: string };
  usage: UsageRecord[];
  balanceProvider?: "deepseek" | "openai";
}

export const providerDefaults = {
  custom: { model: "", visionModel: "", api: "", keyUrl: "" },
  deepseek: { model: "deepseek-flash", visionModel: "deepseek-flash", api: "https://api.deepseek.com", keyUrl: "https://platform.deepseek.com/api_keys" },
  openai: { model: "gpt-5.4-mini", visionModel: "gpt-5.4-mini", api: "https://api.openai.com/v1", keyUrl: "https://platform.openai.com/api-keys" }
};

export interface ConnectionDraft {
  baseUrl?: string;
  provider: StudioProvider;
  model?: string;
  visionModel?: string;
  apiKey?: string;
}

export interface AccountBalance {
  available: boolean;
  amounts: { currency: string; total: string }[];
}
