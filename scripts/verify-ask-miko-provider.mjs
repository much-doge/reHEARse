#!/usr/bin/env node
/**
 * Read-only deployment gate for Ask Miko's OpenAI provider.
 *
 * A healthy app and a valid API key are not enough: a retired model returns
 * HTTP 404 from /v1/responses while /api/health stays green. This gate checks
 * the configured model exists and can produce the exact JSON-schema reply the
 * app expects. It never prints the key, prompt, or generated reply.
 *
 * Usage:
 *   node scripts/verify-ask-miko-provider.mjs --env-file /opt/rehearse/.env.production
 *   node scripts/verify-ask-miko-provider.mjs --model gpt-5.4-nano
 *
 * The live schema canary runs by default. `--model-only` is diagnostic only:
 * a retired model can still return 200 from /v1/models while /v1/responses
 * returns 404, so a model-list check alone is not a deployment gate.
 */

import { readFileSync } from "node:fs";

function parseArgs(argv) {
  const args = { live: true, envFile: null, model: null, baseUrl: null };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--live") args.live = true;
    else if (value === "--model-only") args.live = false;
    else if (value === "--env-file") args.envFile = argv[++index] ?? null;
    else if (value === "--model") args.model = argv[++index] ?? null;
    else if (value === "--base-url") args.baseUrl = argv[++index] ?? null;
    else if (value === "--help" || value === "-h") {
      console.log("Usage: node scripts/verify-ask-miko-provider.mjs [--env-file PATH] [--model MODEL] [--base-url URL] [--model-only]");
      process.exit(0);
    } else {
      throw new Error(`unknown_argument:${value}`);
    }
  }
  return args;
}

function readEnvFile(path) {
  const values = {};
  const text = readFileSync(path, "utf8");
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    values[key] = value;
  }
  return values;
}

function resolveConfig(args) {
  const file = args.envFile ? readEnvFile(args.envFile) : {};
  const pick = (key, fallback = "") => args[key] ?? file[key] ?? process.env[key] ?? fallback;
  const apiKey = pick("apiKey", fallbackFromKey("OPENAI_API_KEY", args, file));
  const model = pick("model", fallbackFromKey("OPENAI_MODEL", args, file));
  const provider = pick("provider", fallbackFromKey("FEEDBACK_PROVIDER", args, file));
  const baseUrl = (pick("baseUrl", fallbackFromKey("OPENAI_API_URL", args, file)) || "https://api.openai.com/v1").replace(/\/$/, "");
  return { apiKey: apiKey.trim(), model: model.trim(), provider: provider.trim(), baseUrl };
}

function fallbackFromKey(key, args, file) {
  if (key === "OPENAI_API_KEY") return file[key] ?? process.env[key] ?? "";
  if (key === "OPENAI_MODEL") return args.model ?? file[key] ?? process.env[key] ?? "";
  if (key === "FEEDBACK_PROVIDER") return file[key] ?? process.env[key] ?? "";
  if (key === "OPENAI_API_URL") return args.baseUrl ?? file[key] ?? process.env[key] ?? "";
  return "";
}

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["contractVersion", "replyText"],
  properties: {
    contractVersion: { type: "string", enum: ["ask-miko-provider-reply.v1"] },
    replyText: { type: "string", minLength: 1 },
  },
};

function outputText(value) {
  if (!value || typeof value !== "object" || value.status !== "completed" || !Array.isArray(value.output)) return null;
  for (const item of value.output) {
    if (!item || typeof item !== "object" || !Array.isArray(item.content)) continue;
    for (const content of item.content) {
      if (content && typeof content === "object" && content.type === "output_text" && typeof content.text === "string") return content.text;
    }
  }
  return null;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const config = resolveConfig(args);
  if (config.provider.toLowerCase() !== "openai") throw new Error("ask_miko_provider_must_be_openai");
  if (!config.apiKey) throw new Error("openai_api_key_required");
  if (!config.model) throw new Error("openai_model_required");

  const headers = { authorization: `Bearer ${config.apiKey}` };
  const modelResponse = await fetch(`${config.baseUrl}/models/${encodeURIComponent(config.model)}`, { headers, signal: AbortSignal.timeout(15_000) });
  if (!modelResponse.ok) {
    const body = await modelResponse.text().catch(() => "");
    const hint = body.includes("deprecated") ? "model_deprecated" : "model_not_available";
    throw new Error(`ask_miko_${hint}:${config.model}:http_${modelResponse.status}`);
  }

  if (args.live) {
    const response = await fetch(`${config.baseUrl}/responses`, {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({
        model: config.model,
        input: [{ role: "user", content: "Reply with a very short greeting. Do not include personal data." }],
        text: { format: { type: "json_schema", name: "ask_miko_reply", schema, strict: true } },
        max_output_tokens: 512,
        store: false,
      }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!response.ok) throw new Error(`ask_miko_live_request_failed:${config.model}:http_${response.status}`);
    const envelope = await response.json();
    const text = outputText(envelope);
    if (!text) throw new Error(`ask_miko_live_response_incomplete:${config.model}`);
    let reply;
    try { reply = JSON.parse(text); } catch { throw new Error(`ask_miko_live_response_not_json:${config.model}`); }
    if (reply?.contractVersion !== "ask-miko-provider-reply.v1" || typeof reply?.replyText !== "string" || !reply.replyText.trim()) {
      throw new Error(`ask_miko_live_response_schema_invalid:${config.model}`);
    }
  }

  console.log(`ask_miko_provider_ready model=${config.model} live=${args.live ? "yes" : "no"}`);
}

main().catch((error) => {
  console.error(`ask_miko_provider_check_failed ${error instanceof Error ? error.message : "unknown_error"}`);
  process.exitCode = 1;
});
