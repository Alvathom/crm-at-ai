// CRM A.T AI · função "ai" (Supabase Edge Function)
// Leva as perguntas dos agentes até a IA (Claude) sem expor a chave no site.
// Só responde para quem é da equipe do CRM, com limite diário por pessoa.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { t, messages, tools } = await req.json();
    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY") || req.headers.get("apikey") || "",
      { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } },
    );
    const { data: n, error } = await sb.rpc("crm_ai_tick", { t });
    if (error) return json({ erro: error.message }, 500);
    if (n === -1) return json({ erro: "Sem acesso ao CRM" }, 403);
    if (n === -2) return json({ erro: "Limite diário de uso da IA atingido" }, 429);

    const key = Deno.env.get("ANTHROPIC_API_KEY");
    if (!key) return json({ erro: "Falta cadastrar ANTHROPIC_API_KEY nos Secrets" }, 500);
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: Deno.env.get("AI_MODEL") || "claude-sonnet-5-5",
        max_tokens: 2048,
        messages,
        ...(Array.isArray(tools) && tools.length ? { tools } : {}),
      }),
    });
    const d = await r.json();
    if (!r.ok) return json({ erro: d?.error?.message || "Erro da IA" }, r.status === 429 ? 429 : 502);
    return json({ content: d.content, stop_reason: d.stop_reason });
  } catch (e) {
    return json({ erro: String(e) }, 500);
  }
});
