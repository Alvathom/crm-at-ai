# Gera template/index.html (CRM A.T AI, Supabase) a partir do index.html da KEG Melo (versão Claude)
import re,sys
src=open('/home/claude/site/index.html').read();s=src
def rep(a,b,n=1):
  global s;c=s.count(a);assert c==n,(a[:80],c);s=s.replace(a,b)
# 1. scripts do Supabase antes do app
i=s.index('<div class="jvfab hide" id="jvFab">')
s=s[:i]+'<script src="config.js"></script>\n<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>\n<script src="supa.js"></script>\n'+s[i:]
# 2. imagens com URL completa
rep("const img=id=>/^(demo|videos|fotos)\\/[\\w.-]+$/.test(id)?id:'/_blob/'+encodeURIComponent(id);",
    "const img=id=>/^https:\\/\\//.test(String(id))?id:/^(demo|videos|fotos)\\/[\\w.-]+$/.test(id)?id:'/_blob/'+encodeURIComponent(id);")
# 3. pasta: arquivos no bucket privado com link temporário
rep("""${i.f?`<a href="/_blob/${encodeURIComponent(i.f.id)}" target="_blank" rel="noopener">""","""${i.f?`<a href="#" data-pzopen="${esc(i.f.id)}">""")
rep("const r=await assets.upload(f),old=pzItems(pzLead)","const r=await assets.upload(f,{private:true}),old=pzItems(pzLead)")
rep("$('#pzItems').addEventListener('click',e=>{const t=e.target,it=pzItems(pzLead);",
    "$('#pzItems').addEventListener('click',e=>{const t=e.target,it=pzItems(pzLead);const po=t.closest&&t.closest('[data-pzopen]');if(po){e.preventDefault();CRMAT.assets.signed(po.dataset.pzopen).then(u=>window.open(u,'_blank','noopener')).catch(()=>flash('Não foi possível abrir o arquivo.'));return}")
# 4. login por e-mail
rep('<label>Usuário<input id="lgUser" autocomplete="username" autocapitalize="none"></label>','<label>E-mail<input id="lgUser" type="email" autocomplete="username" autocapitalize="none"></label>')
rep('<button type="button" class="linkb hide" id="lgReset">Redefinir a senha do master</button>','<button type="button" class="linkb" id="lgReset">Esqueci a senha</button>')
rep('<div class="hide" id="rsBox" style="display:grid;gap:12px"><label>Nova senha do master<input id="rsPass" type="password" autocomplete="new-password"></label><button type="button" class="btn navy sm" id="rsGo">Salvar nova senha</button></div>',
    '<div class="hide" id="rsBox" style="display:grid;gap:12px"><p class="meta" style="margin:0">Enviaremos um link para criar uma nova senha no e-mail informado acima.</p><button type="button" class="btn navy sm" id="rsGo">Enviar link de nova senha</button></div>')
rep('<label>Usuário<input id="suUser" value="kelly" autocapitalize="none"></label>','<label>E-mail (para entrar)<input id="suEmail" type="email" autocapitalize="none"></label>\n    <label>Usuário do link (ex.: kelly)<input id="suUser" autocapitalize="none"></label>')
rep('<label>Usuário<input id="amUser" autocapitalize="none" placeholder="ex.: joao"></label></div>','<label>Usuário do link<input id="amUser" autocapitalize="none" placeholder="ex.: joao"></label></div>\n        <label>E-mail do corretor (para entrar)<input id="amEmail" type="email" autocapitalize="none"></label>')
# estado do CRM
rep("const m=ME(),master=equipe.find(x=>x.papel==='master');","const m=ME(),master=equipe.find(x=>x.papel==='master')||(HAS_MASTER?{papel:'master'}:null);")
rep("!master?(isOwn?'setup':'wait'):!m?'login':'in';","!master?'setup':!m?'login':'in';")
rep("show('#lgReset',st==='login'&&isOwn);","show('#lgReset',st==='login');")
# login
rep("""  const u=$('#lgUser').value.trim().toLowerCase(),pw=$('#lgPass').value,m=equipe.find(x=>x.login===u);
  const ok=m&&m.ativo!==false&&await hashPw(pw,m.salt)===m.hash;
  if(!ok){fails++;if(fails>=5){lockUntil=Date.now()+30000;fails=0}err.textContent=m&&m.ativo===false?'Este acesso está suspenso. Fale com o master.':'Usuário ou senha incorretos.';return}
  err.textContent='';$('#lgPass').value='';setSess(m.id);renderCRM();flash('Bem-vindo(a), '+m.nome+'! Conte comigo!');""",
"""  const u=$('#lgUser').value.trim().toLowerCase(),pw=$('#lgPass').value;let id=null;
  try{id=await CRMAT.auth.signIn(u,pw)}catch(e2){fails++;if(fails>=5){lockUntil=Date.now()+30000;fails=0}err.textContent=/confirm/i.test(e2.message||'')?'Confirme o seu e-mail antes de entrar.':'E-mail ou senha incorretos.';return}
  err.textContent='Entrando…';$('#lgPass').value='';setSess(id);
  for(let i=0;i<30&&!ME();i++)await new Promise(r=>setTimeout(r,200));
  const m=ME();if(!m){err.textContent='Este acesso não está ativo neste CRM. Fale com o master.';await CRMAT.auth.signOut();setSess(null);return}
  err.textContent='';renderCRM();flash('Bem-vindo(a), '+m.nome+'!');""")
rep("$('#logout').addEventListener('click',()=>{setSess(null);renderCRM()});","$('#logout').addEventListener('click',async()=>{setSess(null);try{await CRMAT.auth.signOut()}catch(e){}renderCRM()});")
# primeiro acesso
rep("""  e.preventDefault();const n=$('#suNome').value.trim(),u=$('#suUser').value.trim().toLowerCase(),p=$('#suPass').value;""",
    """  e.preventDefault();const n=$('#suNome').value.trim(),u=$('#suUser').value.trim().toLowerCase(),p=$('#suPass').value,em=$('#suEmail').value.trim().toLowerCase();
  if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(em)){$('#suErr').textContent='Informe um e-mail válido.';return}""")
rep("""  try{const ref=await db.collection('equipe').add({nome:n,login:u,papel:'master',ativo:true,...await newPw(p),criado:new Date().toISOString()});setSess(ref.id);renderCRM()}catch(err){$('#suErr').textContent='Não foi possível salvar. Tente novamente.'}""",
    """  try{$('#suErr').textContent='Criando o acesso…';const id=await CRMAT.auth.setupMaster(em,p);await db.collection('equipe').doc(id).set({nome:n,login:u,email:em,papel:'master',ativo:true,criado:new Date().toISOString()});
    if(!pmap[u])await db.collection('perfis').doc(u).set({nome:n,tit:'Corretor(a) de Imóveis',tel:'',creci:'',esp:'',anos:'',reg:'',mail:em,bio:'',foto:'',atual:new Date().toISOString()});
    HAS_MASTER=true;setSess(id);for(let i=0;i<30&&!ME();i++)await new Promise(r=>setTimeout(r,200));$('#suErr').textContent='';renderCRM()}catch(err){$('#suErr').textContent=err&&err.message?err.message:'Não foi possível salvar. Tente novamente.'}""")
rep("""$('#rsGo').addEventListener('click',async()=>{const p=$('#rsPass').value,m=equipe.find(x=>x.papel==='master');if(p.length<6){$('#lgErr').textContent='A nova senha precisa ter 6 caracteres ou mais.';return}
  try{await db.collection('equipe').doc(m.id).update(await newPw(p));$('#rsPass').value='';$('#rsBox').classList.add('hide');$('#lgErr').textContent='Senha do master redefinida. Entre com o usuário '+m.login+'.'}catch(e){$('#lgErr').textContent='Não foi possível redefinir.'}});""",
    """$('#rsGo').addEventListener('click',async()=>{const em=$('#lgUser').value.trim().toLowerCase();if(!/@/.test(em)){$('#lgErr').textContent='Digite o seu e-mail no campo acima.';return}
  try{await CRMAT.auth.sendReset(em);$('#rsBox').classList.add('hide');$('#lgErr').textContent='Enviamos um link para '+em+'. Abra o e-mail e crie a nova senha.'}catch(e){$('#lgErr').textContent='Não foi possível enviar o link agora.'}});""")
# corretores
rep("""  if(equipe.some(x=>x.login===u)){err.textContent='Esse usuário já existe.';return}""","""  if(equipe.some(x=>x.login===u)){err.textContent='Esse usuário já existe.';return}
  const em=$('#amEmail').value.trim().toLowerCase();if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(em)){err.textContent='Informe o e-mail do corretor.';return}""")
rep("""    await db.collection('equipe').add({nome:n,login:u,papel:'corretor',ativo:true,...extra,...await newPw(p),criado:new Date().toISOString()});""",
    """    err.textContent='Criando o acesso…';const nid=await CRMAT.auth.addMember(em,p,'corretor');await db.collection('equipe').doc(nid).set({nome:n,login:u,email:em,papel:'corretor',ativo:true,...extra,criado:new Date().toISOString()});""")
rep("""['#amNome','#amUser','#amPass','#amCreci','#amTel','#amEsp'].forEach(x=>$(x).value='');err.textContent='';flash(n+' foi adicionado(a). Passe o usuário e a senha para ele(a).')}catch(e2){err.textContent='Não foi possível adicionar.'}""",
    """['#amNome','#amUser','#amEmail','#amPass','#amCreci','#amTel','#amEsp'].forEach(x=>$(x).value='');err.textContent='';flash(n+' foi adicionado(a). Passe o e-mail e a senha para ele(a).')}catch(e2){err.textContent=e2&&/registered|already/i.test(e2.message||'')?'Esse e-mail já tem conta. Use outro e-mail.':(e2&&e2.message)||'Não foi possível adicionar.'}""")
rep("""  if(b.dataset.pw){pwTarget=equipe.find(m=>m.id===b.dataset.pw);$('#pwT').textContent='Nova senha para '+pwTarget.nome;$('#pwNew').value='';$('#pwErr').textContent='';$('#dPw').showModal()}""",
    """  if(b.dataset.pw){const m=equipe.find(x=>x.id===b.dataset.pw);if(!m||!m.email){flash('Este corretor não tem e-mail cadastrado.');return}try{await CRMAT.auth.sendReset(m.email);flash('Link de nova senha enviado para '+m.email+'.')}catch(e2){flash('Não foi possível enviar o link agora.')}}""")
rep("""try{await db.collection('equipe').doc(m.id).update({ativo:m.ativo===false});""","""try{await CRMAT.auth.setActive(m.id,m.ativo===false);await db.collection('equipe').doc(m.id).update({ativo:m.ativo===false});""")
rep("""await db.collection('equipe').doc(m.id).delete();flash(""","""await CRMAT.auth.setActive(m.id,false);await db.collection('equipe').doc(m.id).update({ativo:false,removido:true});flash(""")
# equipe removida não aparece
s=s.replace("const ME=()=>sess&&equipe.find(m=>m.id===sess.id&&m.ativo!==false)||null;","const ME=()=>sess&&equipe.find(m=>m.id===sess.id&&m.ativo!==false&&!m.removido)||null;",1)
# init: sessão persistente + tem master
rep("  if(!db){isEd=false;const st=","  try{HAS_MASTER=await CRMAT.auth.hasMaster()}catch(e){}\n  try{const id=await CRMAT.auth.sessionUid();if(id)setSess(id)}catch(e){}\n  if(!db){isEd=false;const st=")
s=s.replace("let sess=null","let HAS_MASTER=false,sess=null",1) if "let sess=null" in s else s.replace("const ME=()=>","let HAS_MASTER=false;\nconst ME=()=>",1)
# fase 1 sem IA: esconde agentes
i=s.index('\n<body>');s=s[:i]+'\n<body class="noai">'+s[i+7:]
s=s.replace('.help details{','body.noai [data-tab=tAss],body.noai #tabJur,body.noai #jvFab,body.noai #consLinkBox,body.noai .docai,body.noai #lgReset.hide2{display:none!important}\n.help details{',1)
s=s.replace("function jvFabSync(){","function jvFabSync(){if(document.body.classList.contains('noai')){$('#jvFab').classList.add('hide');return}",1)
# sessão: sessionStorage -> não expira em 12h (o Supabase controla)
s=s.replace("()=>{eqLoaded=true;flash('Não foi possível carregar a equipe.')}","()=>{eqLoaded=true;renderCRM();flash('Não foi possível conectar ao banco. Verifique a instalação.')}",1)
s=s.replace('<small>CRM imobiliário</small>','<small>CRM A.T AI</small>',1)
s=s.replace('<h2>CRM KEG Melo</h2>','<h2>CRM KEG Melo <small style="font-size:12px;opacity:.7;font-weight:600">· CRM A.T AI</small></h2>',1)
open('/home/claude/crm-at-ai/template/index.html','w').write(s);print('ok',len(s))
