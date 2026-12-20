<!-- Mapa do código gerado pelo Graphify em 20/12/2026 (leitura estrutural, sem IA). -->
# Leia antes de mexer no código

Este arquivo resume a estrutura do código deste repositório: as funções principais, quem chama quem e os grupos do sistema.
Para IAs (Muse, Claude e outras): leiam este resumo primeiro e abram só os arquivos e funções que a tarefa precisa, em vez de ler o repositório inteiro.

Nota: nomes terminados em `.html.js` são os scripts que ficam dentro da página `.html` de mesmo nome.
Este arquivo não é usado pelo site. Pode ser apagado sem quebrar nada.

---

# Graph Report - Alvathom_crm-at-ai  (2026-12-20)

## Corpus Check
- Corpus is ~23,870 words - fits in a single context window. You may not need a graph.

## Summary
- 306 nodes · 572 edges · 30 communities (21 shown, 9 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- keg-melo: capData, confirmDel, csAsk
- template: avUpd, capData, confirmDel
- keg-melo: aiReady, aiSys, answer
- template: applyProfile, brokerOf, card
- template: agSel, capCard, jvFabSync
- keg-melo: agSel, capCard, jvFabSync
- supabase: public.crm_ai_tick, public.crm_add_member, public.
- keg-melo: applyProfile, brokerOf, card
- template: aiReady, aiSys, answer
- keg-melo: copyTxt, flash, histHtml
- template: copyTxt, flash, histHtml
- clients: public.crm_add_member, public.crm_claim_master, pub
- template: jvAfterSpeak, jvAsk, jvHandle
- template: browserSpeak, micUI, pickVoice
- keg-melo: docExtra, docFill, docHTML
- keg-melo: faltas, metaCsv, openExp
- keg-melo: nextCod, openImv, respOptions
- template: docExtra, docFill, docHTML
- template: nextCod, openImv, respOptions
- keg-melo: micUI, sendVoice, setVoice
- : json
- keg-melo: avUpd, crCalc, upd

## God Nodes (most connected - your core abstractions)
1. `renderCRM()` - 15 edges
2. `renderCRM()` - 15 edges
3. `jvAsk()` - 11 edges
4. `jvAsk()` - 11 edges
5. `spk()` - 9 edges
6. `spk()` - 9 edges
7. `public.members` - 8 edges
8. `renderLeads()` - 8 edges
9. `jvListen()` - 8 edges
10. `public.members` - 8 edges

## Surprising Connections (you probably didn't know these)
- `public.members` --references--> `auth.users`  [EXTRACTED]
  supabase/schema.sql →   _Bridges community 13 → community 7_
- `renderStale()` --calls--> `brokerOf()`  [EXTRACTED]
  keg-melo/index.html.js → keg-melo/index.html.js  _Bridges community 9 → community 5_
- `applyProfile()` --calls--> `upd()`  [EXTRACTED]
  keg-melo/index.html.js → keg-melo/index.html.js  _Bridges community 24 → community 9_
- `renderCRM()` --calls--> `docFill()`  [EXTRACTED]
  keg-melo/index.html.js → keg-melo/index.html.js  _Bridges community 5 → community 17_
- `renderCRM()` --calls--> `jvListen()`  [EXTRACTED]
  keg-melo/index.html.js → keg-melo/index.html.js  _Bridges community 5 → community 2_

## Import Cycles
- None detected.

## Communities (30 total, 9 thin omitted)

### Community 0 - "keg-melo: capData, confirmDel, csAsk"
Cohesion: 0.11
Nodes (22): csAsk(), csSay(), csSys(), finCats(), finCom(), hashPw(), jrAsk(), jrSay() (+14 more)

### Community 1 - "template: avUpd, capData, confirmDel"
Cohesion: 0.12
Nodes (19): avUpd(), crCalc(), finCats(), finCom(), hashPw(), mkAsk(), mkCopy(), mkSay() (+11 more)

### Community 2 - "keg-melo: aiReady, aiSys, answer"
Cohesion: 0.13
Nodes (23): aiReady(), aiSys(), answer(), ask(), askAI(), browserSpeak(), jvAfterSpeak(), jvAsk() (+15 more)

### Community 3 - "template: applyProfile, brokerOf, card"
Cohesion: 0.14
Nodes (19): applyProfile(), brokerOf(), card(), faltas(), imvLink(), legenda(), loadProfile(), metaCsv() (+11 more)

### Community 4 - "template: agSel, capCard, jvFabSync"
Cohesion: 0.15
Nodes (17): agSel(), capCard(), jvFabSync(), jvOpenPanel(), jvTogUI(), kcard(), renderCaps(), renderCRM() (+9 more)

### Community 5 - "keg-melo: agSel, capCard, jvFabSync"
Cohesion: 0.17
Nodes (16): agSel(), capCard(), jvFabSync(), jvOpenPanel(), kcard(), renderCaps(), renderCRM(), renderDash() (+8 more)

### Community 7 - "supabase: public.crm_ai_tick, public.crm_add_member, public."
Cohesion: 0.20
Nodes (13): public.ai_uso, public.crm_ai_tick(), docs_tenant_col, public.ai_uso, public.crm_add_member(), public.crm_ai_tick(), public.crm_claim_master(), public.crm_has_master() (+5 more)

### Community 9 - "keg-melo: applyProfile, brokerOf, card"
Cohesion: 0.20
Nodes (14): applyProfile(), brokerOf(), card(), imvLink(), legenda(), loadProfile(), openByCode(), openView() (+6 more)

### Community 10 - "template: aiReady, aiSys, answer"
Cohesion: 0.19
Nodes (13): aiReady(), aiSys(), answer(), ask(), askAI(), csAsk(), csSay(), csSys() (+5 more)

### Community 11 - "keg-melo: copyTxt, flash, histHtml"
Cohesion: 0.17
Nodes (12): copyTxt(), flash(), histHtml(), moveCap(), moveLead(), openCap(), openLead(), openPasta() (+4 more)

### Community 12 - "template: copyTxt, flash, histHtml"
Cohesion: 0.17
Nodes (12): copyTxt(), flash(), histHtml(), moveCap(), moveLead(), openCap(), openLead(), openPasta() (+4 more)

### Community 13 - "clients: public.crm_add_member, public.crm_claim_master, pub"
Cohesion: 0.31
Nodes (9): docs_tenant_col, public.crm_add_member(), public.crm_claim_master(), public.crm_has_master(), public.crm_is_master(), public.crm_is_member(), public.crm_set_active(), public.docs (+1 more)

### Community 14 - "template: jvAfterSpeak, jvAsk, jvHandle"
Cohesion: 0.29
Nodes (10): jvAfterSpeak(), jvAsk(), jvHandle(), jvListen(), jvPause(), jvResume(), jvSay(), jvState() (+2 more)

### Community 15 - "template: browserSpeak, micUI, pickVoice"
Cohesion: 0.22
Nodes (9): browserSpeak(), micUI(), pickVoice(), sendVoice(), setVoice(), speakNow(), speakOut(), stopSpeak() (+1 more)

### Community 17 - "keg-melo: docExtra, docFill, docHTML"
Cohesion: 0.50
Nodes (5): docExtra(), docFill(), docHTML(), docPrefill(), docRender()

### Community 18 - "keg-melo: faltas, metaCsv, openExp"
Cohesion: 0.40
Nodes (5): faltas(), metaCsv(), openExp(), pageLink(), runExp()

### Community 19 - "keg-melo: nextCod, openImv, respOptions"
Cohesion: 0.40
Nodes (5): nextCod(), openImv(), respOptions(), thumbs(), vidNote()

### Community 20 - "template: docExtra, docFill, docHTML"
Cohesion: 0.50
Nodes (5): docExtra(), docFill(), docHTML(), docPrefill(), docRender()

### Community 21 - "template: nextCod, openImv, respOptions"
Cohesion: 0.40
Nodes (5): nextCod(), openImv(), respOptions(), thumbs(), vidNote()

### Community 22 - "keg-melo: micUI, sendVoice, setVoice"
Cohesion: 0.50
Nodes (4): micUI(), sendVoice(), setVoice(), voiceInit()

### Community 24 - "keg-melo: avUpd, crCalc, upd"
Cohesion: 0.67
Nodes (3): avUpd(), crCalc(), upd()

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `public.members` connect `supabase: public.crm_ai_tick, public.crm_add_member, public.` to `clients: public.crm_add_member, public.crm_claim_master, pub`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Should `keg-melo: capData, confirmDel, csAsk` be split into smaller, more focused modules?**
  _Cohesion score 0.10846560846560846 - nodes in this community are weakly interconnected._
- **Should `template: avUpd, capData, confirmDel` be split into smaller, more focused modules?**
  _Cohesion score 0.12 - nodes in this community are weakly interconnected._
- **Should `keg-melo: aiReady, aiSys, answer` be split into smaller, more focused modules?**
  _Cohesion score 0.12648221343873517 - nodes in this community are weakly interconnected._
- **Should `template: applyProfile, brokerOf, card` be split into smaller, more focused modules?**
  _Cohesion score 0.14035087719298245 - nodes in this community are weakly interconnected._
- **Should `keg-melo: addMember, changePassword, collection` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Should `template: addMember, changePassword, collection` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._