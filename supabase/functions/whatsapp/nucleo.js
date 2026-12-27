// CRM A.T AI · regras do WhatsApp (sem banco e sem internet, para poder testar).
// Assinatura, situação que só avança e janela de 24h seguem ideias do WACRM
// (https://github.com/ArnasDon/wacrm), MIT, Copyright (c) 2026 Arnas Donauskas. Ver LICENCA-WACRM.txt.
export const MAX = 3 * 1024 * 1024;
const enc = new TextEncoder();
const igual = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export async function assinaturaOk(corpo, cab, segredo) {
  if (!segredo || !cab || !cab.startsWith("sha256=")) return false;
  const k = await crypto.subtle.importKey("raw", enc.encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return igual(cab.slice(7).toLowerCase(), hex(await crypto.subtle.sign("HMAC", k, enc.encode(corpo))));
}
export async function tokenOk(a, b) {
  if (!a || !b) return false;
  const h = async (x) => hex(await crypto.subtle.digest("SHA-256", enc.encode(x)));
  return igual(await h(a), await h(b));
}
const dig = (s) => String(s || "").replace(/\D/g, "");
const ROT = ["Nome", "WhatsApp", "Interesse", "Região", "Região de interesse", "Renda bruta familiar", "FGTS", "Entrada disponível", "Primeiro imóvel", "Imóvel", "Área", "Dormitórios", "Vagas", "Valor que espero", "Data desejada", "Origem"];
// Lê a mensagem que os formulários do site montam. Devolve null se for uma conversa comum.
export function lerFormulario(txt) {
  const ls = String(txt || "").replace(/\r/g, "").split("\n").map((l) => l.trim());
  if (!/^Olá/.test(ls[0]) || !ls.some((l) => /^Nome: \S/.test(l)) || !ls.some((l) => /^WhatsApp: \S/.test(l))) return null;
  const c = {}, livre = []; let aceite = "", ofertas = false, reg = "", est = "";
  for (const l of ls.slice(1)) {
    if (!l) continue;
    if (/^Aceite LGPD|^✅ Concordo/.test(l)) { aceite = (/\(([^)]*\d{4})\)/.exec(l) || [])[1] || "site"; if (/pelo WhatsApp: Sim/.test(l)) ofertas = true; reg = (/Registrado em ([\d/]+,? [\d:]+)/.exec(l) || [])[1] || ""; continue; }
    if (/^✅ Aceito receber ofertas/.test(l)) { ofertas = true; continue; }
    if (/^Estimativa do site/.test(l)) { est = l; continue; }
    if (/^Pode (confirmar|fazer a simulação)/.test(l)) continue;
    const m = /^([^:]{3,24}):\s*(.*)$/.exec(l);
    if (m && ROT.includes(m[1]) && !(m[1] in c)) c[m[1]] = m[2]; else livre.push(l);
  }
  const cab = ls[0], tipo = /agendar uma visita/.test(cab) ? "visita" : /pré-análise/.test(cab) ? "credito" : /uma avaliação/.test(cab) ? "avaliacao" : "contato";
  const d = /(\d{2})\/(\d{2})\/(\d{4})(?: às (\d{2}:\d{2}))?/.exec(c["Data desejada"] || "");
  const im = /^(\S+)(?: – (.*))?, ([^,]*)$/.exec(c["Imóvel"] || "") || [];
  const ex = tipo === "credito" ? ["Renda bruta familiar", "FGTS", "Entrada disponível", "Primeiro imóvel"].filter((k) => c[k]).map((k) => k + ": " + c[k]) : [];
  if (est) ex.push(est);
  return { tipo, nome: c.Nome.slice(0, 80), tel: c.WhatsApp.slice(0, 25), aceite, ofertas, reg, cod: (/\((KG-\d+|[A-Z]{1,5}-\d+)\)/i.exec(cab) || [])[1] || "",
    bairro: tipo === "avaliacao" ? im[2] || "" : c["Região"] || c["Região de interesse"] || "", int: c.Interesse || (tipo === "credito" ? "Minha Casa Minha Vida" : "Comprar"),
    prox: d ? `${d[3]}-${d[2]}-${d[1]}` : "", hora: (d && d[4]) || "", obs: [...ex, ...livre].join("\n").slice(0, 1200),
    imTipo: im[1] || "", cid: im[3] || "", area: dig((c["Área"] || "").replace(/m².*/, "")), q: c["Dormitórios"] || "", v: c.Vagas || "", ped: Number(dig(c["Valor que espero"])) || 0, alugar: /alugar meu/i.test(cab) };
}
const SAIR = /^\s*(sair|parar|pare|descadastrar|cancelar ofertas|n[aã]o quero (mais )?(receber )?ofertas)\s*[.!]?\s*$/i;
const NOME = { visita: "pedido de visita", credito: "pré-análise de crédito", avaliacao: "avaliação de imóvel", contato: "contato" };
export function montar(m, agora) {
  const f = m.tipo === "text" ? lerFormulario(m.texto) : null, sair = SAIR.test(m.texto);
  const h = [{ t: agora, x: f ? `Mensagem do site pelo WhatsApp (${NOME[f.tipo]})${f.aceite ? " · aceite LGPD " + f.aceite : " · SEM aceite LGPD"} · ofertas: ${f.ofertas ? "Sim" : "Não"}` : "Primeiro contato pelo WhatsApp" }];
  const ac = f && f.aceite ? { aceiteVersao: f.aceite, aceiteEm: agora } : {};
  const of = { ofertas: f && f.ofertas ? "Sim" : "Não", ofertasEm: f && f.ofertas ? agora : "" };
  if (f && f.tipo === "avaliacao") return { col: "captacoes", cod: "", auto: false, up: {}, novo: { prop: f.nome, tel: f.tel, wa: m.tel, end: "", bairro: f.bairro, cid: f.cid, orig: "Site", tipo: f.imTipo, fin: f.alugar ? "Aluguel" : "Venda", ped: f.ped, aval: 0, area: f.area, q: f.q, v: f.v, com: "", status: "prospec", capt: "", val: "", prox: "", obs: f.obs, exc: false, docs: [], hist: h, ...ac, ...of, criado: agora, atual: agora } };
  const novo = { nome: (f ? f.nome : m.nome) || "Contato " + m.tel, tel: f ? f.tel : m.tel, wa: m.tel, email: "", bairro: f ? f.bairro : "", int: f ? f.int : "", orig: f ? "Site" : "WhatsApp", status: f && f.tipo === "visita" ? "visita" : "novo", temp: f ? "Quente" : "Morno", prox: f ? f.prox : "", hora: f ? f.hora : "", valor: "", vf: "", imv: "", resp: "", obs: f ? f.obs : m.texto.slice(0, 300), hist: h, ...ac, ...of, criado: agora, atual: agora };
  let up = { atual: agora };
  if (f) up = { ...up, temp: "Quente", hist: h, obs: f.obs, ...ac, ...(f.ofertas ? of : {}), ...(f.bairro ? { bairro: f.bairro } : {}), ...(f.prox ? { prox: f.prox, hora: f.hora } : {}), ...(f.tipo === "visita" ? { status: "visita" } : {}) };
  if (sair) up = { ...up, ofertas: "Não", ofertasEm: "" };
  return { col: "leads", cod: f ? f.cod : "", auto: !f, novo, up };
}
export function texto(m) {
  const leg = (t, c) => "[" + t + "]" + (c ? " " + c : "");
  switch (m.type) {
    case "text": return m.text?.body || "";
    case "image": return leg("Foto", m.image?.caption); case "video": return leg("Vídeo", m.video?.caption);
    case "audio": return "[Áudio]"; case "sticker": return "[Figurinha]";
    case "document": return leg("Documento", m.document?.caption || m.document?.filename);
    case "location": return leg("Localização", [m.location?.name, m.location?.address].filter(Boolean).join(", ") || `${m.location?.latitude}, ${m.location?.longitude}`);
    case "button": return m.button?.text || ""; case "interactive": return m.interactive?.button_reply?.title || m.interactive?.list_reply?.title || "";
    case "contacts": return "[Contato]"; default: return "[Mensagem não suportada]";
  }
}
const ST = { sent: "enviada", delivered: "entregue", read: "lida", failed: "falhou" };
// rpc(nome, args) grava como servidor; rpcPessoa(auth, nome, args) roda com o login de quem está no CRM.
export async function tratar(req, { env, rpc, rpcPessoa, buscar = fetch, agora = () => new Date() }) {
  const cors = { "Access-Control-Allow-Origin": env.SITE || "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
  const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method === "GET") {
    const q = new URL(req.url).searchParams;
    if (q.get("hub.mode") === "subscribe" && q.get("hub.challenge") && await tokenOk(env.WA_VERIFY_TOKEN, q.get("hub.verify_token"))) return new Response(q.get("hub.challenge"), { headers: { "Content-Type": "text/plain" } });
    return json({ erro: "não autorizado" }, 403);
  }
  if (req.method !== "POST") return json({ erro: "método inválido" }, 405);
  if (Number(req.headers.get("content-length") || 0) > MAX) return json({ erro: "grande demais" }, 413);
  const corpo = await req.text();
  if (corpo.length > MAX) return json({ erro: "grande demais" }, 413);
  const cab = req.headers.get("x-hub-signature-256");
  let b;
  if (cab !== null) {                                   // ---- aviso da Meta
    if (!await assinaturaOk(corpo, cab, env.META_APP_SECRET)) return json({ erro: "assinatura inválida" }, 401);
    try { b = JSON.parse(corpo); } catch { return json({ erro: "JSON inválido" }, 400); }
    try {
      for (const e of b.entry || []) for (const c of e.changes || []) {
        const v = c.value || {}, canal = v.metadata?.phone_number_id; if (c.field !== "messages" || !canal) continue;
        for (const m of v.messages || []) {
          if (!m.id || !m.from || m.type === "reaction") continue;
          const seg = Number(m.timestamp), em = seg > 0 ? new Date(Math.min(seg * 1000, agora().getTime())).toISOString() : agora().toISOString();
          const msg = { wamid: m.id, tel: dig(m.from), nome: String(v.contacts?.find((x) => x.wa_id === m.from)?.profile?.name || "").slice(0, 80), tipo: String(m.type || "text"), texto: texto(m).slice(0, 4096), em };
          const r = montar(msg, agora().toISOString());
          await rpc("wa_receber", { p_canal: canal, p_msg: msg, p_col: r.col, p_novo: r.novo, p_up: r.up, p_cod: r.cod, p_auto: r.auto });
        }
        for (const s of v.statuses || []) if (ST[s.status] && s.id) await rpc("wa_status", { p_canal: canal, p_wamid: s.id, p_status: ST[s.status], p_erro: String(s.errors?.[0]?.error_data?.details || s.errors?.[0]?.title || "").slice(0, 300) });
      }
    } catch { return json({ erro: "falha ao gravar" }, 500); }   // a Meta tenta de novo; o wamid único evita duplicar
    return json({ ok: true });
  }
  const auth = req.headers.get("authorization") || "";  // ---- resposta escrita no CRM
  if (!/^Bearer \S+/.test(auth)) return json({ erro: "Entre no CRM." }, 401);
  try { b = JSON.parse(corpo); } catch { return json({ erro: "JSON inválido" }, 400); }
  const txt = String(b.texto || "").trim();
  if (!txt || txt.length > 4096) return json({ erro: "Escreva uma mensagem de até 4096 letras." }, 400);
  try {
    const p = await rpcPessoa(auth, "wa_pode_enviar", { t: String(b.t || ""), p_chave: String(b.chave || "") });
    if (!p || p.erro) return json({ erro: p?.erro || "Sem acesso" }, p?.cod || 403);
    if (!env.WA_TOKEN) return json({ erro: "Falta cadastrar WA_TOKEN nos Secrets" }, 500);
    const r = await buscar(`https://graph.facebook.com/${env.META_API_VERSION || "v21.0"}/${p.canal}/messages`, { method: "POST", headers: { Authorization: "Bearer " + env.WA_TOKEN, "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: p.tel, type: "text", text: { body: txt, preview_url: true } }) });
    const d = await r.json().catch(() => ({})), id = d.messages?.[0]?.id;
    if (!r.ok || !id) return json({ erro: "A Meta recusou o envio" + (d.error?.code ? " (código " + d.error.code + ")" : "") + "." }, 502);
    let por = null; try { por = JSON.parse(atob(auth.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub || null; } catch { /* só para o histórico; o acesso já foi conferido no banco */ }
    try { await rpc("wa_enviada", { p_canal: p.canal, p_wamid: id, p_tel: p.tel, p_texto: txt, p_por: por }); } catch { return json({ ok: true, aviso: "Enviada, mas não ficou no histórico. Não envie de novo." }); }
    return json({ ok: true });
  } catch { return json({ erro: "Não foi possível enviar agora." }, 500); }
}
