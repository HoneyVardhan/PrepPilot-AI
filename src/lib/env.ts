export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return {
    url: url || null,
    anonKey: anonKey || null,
    isConfigured: Boolean(url && anonKey),
  };
}

export function getSupabaseAdminEnv() {
  const { url } = getSupabaseEnv();
  const serviceRoleKey =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return {
    url,
    serviceRoleKey: serviceRoleKey || null,
    isConfigured: Boolean(url && serviceRoleKey),
  };
}

export function getGeminiEnv() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  return {
    apiKey: apiKey || null,
    model,
    isConfigured: Boolean(apiKey),
  };
}

export function getJudge0Env() {
  const apiUrl = process.env.JUDGE0_API_URL?.trim();
  const rapidApiKey =
    process.env.JUDGE0_API_KEY?.trim() ||
    process.env.JUDGE0_RAPIDAPI_KEY?.trim();
  const rapidApiHost =
    process.env.JUDGE0_API_HOST?.trim() ||
    process.env.JUDGE0_RAPIDAPI_HOST?.trim();
  const authToken = process.env.JUDGE0_AUTH_TOKEN?.trim();
  const pythonLanguageId = Number(process.env.JUDGE0_PYTHON_LANGUAGE_ID || "71");

  return {
    apiUrl: apiUrl ? apiUrl.replace(/\/+$/, "") : null,
    rapidApiKey: rapidApiKey || null,
    rapidApiHost: rapidApiHost || null,
    authToken: authToken || null,
    pythonLanguageId: Number.isFinite(pythonLanguageId) ? pythonLanguageId : 71,
    isConfigured: Boolean(apiUrl && (rapidApiKey || !apiUrl.includes("rapidapi"))),
  };
}
