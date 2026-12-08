# CRM A.T AI

Site + CRM para imobiliárias, com banco de dados no Supabase e site no GitHub Pages.
Primeiro cliente: **KEG Melo Negócios Imobiliários** (pasta `keg-melo/`).

## Como funciona
- `template/` – o sistema (site público + CRM). `supa.js` liga o sistema ao Supabase.
- `clients/<cliente>/` – configuração, logo, fotos e dados iniciais de cada cliente.
- `supabase/schema.sql` – banco de dados, regras de segurança e armazenamento de arquivos.
- `python3 build.py <cliente>` – gera a pasta do cliente na raiz, que o GitHub Pages publica.

## Instalar o banco (uma vez por projeto Supabase)
1. Supabase › SQL Editor › New query › cole `supabase/schema.sql` › Run.
2. Authentication › Sign In / Providers › Email: desligue **Confirm email**.
3. Authentication › URL Configuration: em Site URL coloque o endereço do site do cliente.

## Novo cliente
1. Copie `clients/keg-melo` para `clients/<novo>` e troque o `tenant`, o logo e as fotos.
2. `python3 build.py <novo>` e publique.
3. Abra `<endereço>/#crm` e crie o acesso master (primeiro acesso).

## Segurança
- Imóveis e perfis são públicos (vitrine). Leads, captações, equipe, financeiro e pastas só para a equipe logada.
- Documentos dos clientes (RG, holerite) ficam no armazenamento **privado** e abrem só com link temporário.
- A chave `anon public` pode ficar no site. Nunca coloque a `service_role` nem a senha do banco no código.

## Fase 2
Agentes de IA (Java, jurídico, marketing, gestão) via função do Supabase com chave da Anthropic.

## Fase 2 · Agentes de IA
1. Rode `supabase/ia.sql` no SQL Editor (contador e limite de 300 pedidos/dia por pessoa).
2. Crie uma chave em console.anthropic.com (com crédito) e cadastre em Supabase → Edge Functions → Secrets como `ANTHROPIC_API_KEY`. Opcional: `AI_MODEL`.
3. Edge Functions → Deploy a new function → Via Editor → nome `ai` → cole `supabase/functions/ai/index.ts` → Deploy.
4. No `config.js` do cliente, coloque `ai:true` e rode `python3 build.py <cliente>`.
