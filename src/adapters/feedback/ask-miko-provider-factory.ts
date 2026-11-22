import { OpenAIAskMikoProvider } from "./openai-ask-miko-provider";

export function createAskMikoProvider(environment: NodeJS.ProcessEnv = process.env) {
  if ((environment.FEEDBACK_PROVIDER ?? "template").trim().toLowerCase() !== "openai") throw new Error("Ask Miko requires FEEDBACK_PROVIDER=openai");
  const apiKey = environment.OPENAI_API_KEY?.trim();
  const model = environment.OPENAI_MODEL?.trim();
  if (!apiKey || !model) throw new Error("OPENAI_API_KEY and OPENAI_MODEL are required when FEEDBACK_PROVIDER=openai");
  const timeoutMs = positiveInteger(environment.OPENAI_TIMEOUT_MS, 30_000, 300_000);
  const maxOutputTokens = positiveInteger(environment.OPENAI_MAX_OUTPUT_TOKENS, 4_000, 8_000);
  const effort = (environment.OPENAI_REASONING_EFFORT ?? "medium").trim().toLowerCase();
  if (effort && !["none", "minimal", "low", "medium", "high"].includes(effort)) throw new Error("Invalid OPENAI_REASONING_EFFORT");
  return new OpenAIAskMikoProvider({ apiKey, model, apiUrl: environment.OPENAI_API_URL?.trim() || undefined, timeoutMs, maxOutputTokens: Math.min(maxOutputTokens, 4_000), reasoningEffort: effort as "none" | "minimal" | "low" | "medium" | "high" | undefined });
}

function positiveInteger(value: string | undefined, fallback: number, maximum: number) {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > maximum) throw new Error("Invalid Ask Miko provider limit");
  return parsed;
}
