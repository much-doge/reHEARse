export function validateProductionConfig(env = process.env) {
  if (env.LADDER_START_VERSION !== undefined && !["legacy", "original"].includes(env.LADDER_START_VERSION)) throw new Error("invalid_ladder_start_version");
  if (env.NODE_ENV !== "production") throw new Error("production_node_env_required");
  if (!/^[a-f0-9]{64,}$/i.test(env.POSTGRES_PASSWORD ?? "")) throw new Error("strong_database_password_required");
  if (!/^[a-f0-9]{64,}$/i.test(env.SESSION_SECRET ?? "")) throw new Error("strong_session_secret_required");
  if (env.SESSION_COOKIE_SECURE !== "true") throw new Error("secure_cookie_required");
  const origin = new URL(env.PUBLIC_APP_ORIGIN ?? "");
  if (origin.protocol !== "https:" || origin.origin !== env.PUBLIC_APP_ORIGIN) throw new Error("explicit_https_origin_required");
  if (env.FEEDBACK_PROVIDER !== "openai" || !env.OPENAI_API_KEY || !env.OPENAI_MODEL) throw new Error("explicit_openai_configuration_required");
  // A retired model keeps /api/health green but every Ask Miko or Ask Clippy
  // turn returns provider_http_404. The live provider gate is authoritative;
  // this known-bad list prevents an accidental rollback to the models retired
  // on 2026-12-14.
  const retiredModels = new Set(["gpt-5-nano", "gpt-5-mini"]);
  if (retiredModels.has(env.OPENAI_MODEL.trim())) throw new Error("retired_openai_model");
  if (env.CLIPPY_OPENAI_MODEL && retiredModels.has(env.CLIPPY_OPENAI_MODEL.trim())) throw new Error("retired_openai_model");
}
