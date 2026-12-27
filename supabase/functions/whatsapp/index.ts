// CRM A.T AI · função "whatsapp". Publique com "Verify JWT" DESLIGADO: a Meta não manda login.
// A proteção é própria: assinatura da Meta no recebimento e login da equipe no envio.
import { createClient } from "npm:@supabase/supabase-js@2";
import { tratar } from "./nucleo.js";
const g = (k: string) => Deno.env.get(k) || "";
const URL_ = g("SUPABASE_URL");
const sem = { auth: { persistSession: false, autoRefreshToken: false } };
const servidor = createClient(URL_, g("SUPABASE_SERVICE_ROLE_KEY"), sem);
const chamar = async (c: any, n: string, a: unknown) => { const { data, error } = await c.rpc(n, a); if (error) { console.error("whatsapp", n, error.code); throw error; } return data; };
Deno.serve((req) => tratar(req, {
  env: { META_APP_SECRET: g("META_APP_SECRET"), WA_VERIFY_TOKEN: g("WA_VERIFY_TOKEN"), WA_TOKEN: g("WA_TOKEN"), META_API_VERSION: g("META_API_VERSION"), SITE: g("SITE") },
  rpc: (n: string, a: unknown) => chamar(servidor, n, a),
  rpcPessoa: (auth: string, n: string, a: unknown) => chamar(createClient(URL_, g("SUPABASE_ANON_KEY"), { ...sem, global: { headers: { Authorization: auth } } }), n, a),
}));
