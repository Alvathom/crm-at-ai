/* CRM A.T AI · tela Conversas (WhatsApp). Só aparece com wa:true no config.js */
(function(){
  const W=window.CRMAT&&window.CRMAT.wa,nav=document.querySelector('.snav'),fun=document.getElementById('tFunil');
  if(!W||!window.CRMAT.config.wa||!nav||!fun)return;
  const el=(t,p,...f)=>{const e=Object.assign(document.createElement(t),p||{});e.append(...f);return e};
  const st=el('style');st.textContent='.wa{display:grid;grid-template-columns:300px minmax(0,1fr);gap:14px;height:min(70vh,640px)}.wa>div{background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden;display:flex;flex-direction:column;min-height:0}.wal{overflow-y:auto!important}.wal button{display:block;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);padding:12px 14px;color:inherit;font:inherit;cursor:pointer;min-height:56px}.wal button[aria-current=true]{background:var(--soft)}.wal small,.wam small{display:block;font-size:13px;color:var(--mute);overflow-wrap:anywhere}.wah{display:flex;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid var(--line)}.wah b{flex:1}.wam{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px}.wam p{margin:0;max-width:80%;padding:9px 12px;border-radius:14px;background:var(--soft);white-space:pre-wrap;overflow-wrap:anywhere;align-self:flex-start}.wam p.o{align-self:flex-end;background:#0d1f4a;color:#fff}.wam p.o small{color:#cfd6e8}.wam p.f{background:#8c1d18}.waf{display:flex;gap:8px;padding:10px;border-top:1px solid var(--line)}.waf textarea{flex:1;min-height:46px;resize:none}.wav{display:none!important}@media(max-width:760px){.wa{grid-template-columns:minmax(0,1fr)}.wav{display:inline-flex!important}.wa.ab .wal,.wa:not(.ab) .wac{display:none}}';
  const lista=el('div',{className:'wal'}),tit=el('b',{textContent:'Escolha uma conversa'}),volta=el('button',{type:'button',className:'btn ghost sm wav',textContent:'Voltar'}),apaga=el('button',{type:'button',className:'btn ghost sm hide',id:'waDel',textContent:'Apagar conversa'}),msgs=el('div',{className:'wam',id:'waMsgs'}),tx=el('textarea',{id:'waTxt',rows:1,maxLength:4096,placeholder:'Escreva a resposta'}),env=el('button',{type:'submit',className:'btn sm',id:'waGo',textContent:'Enviar'}),form=el('form',{className:'waf hide'},tx,env),av=el('p',{className:'note',id:'waAv'});
  tx.setAttribute('aria-label','Resposta');av.setAttribute('role','status');
  const cx=el('div',{className:'wa'},lista,el('div',{className:'wac'},el('div',{className:'wah'},volta,tit,apaga),msgs,form));
  const sec=el('div',{id:'tWa',className:'hide'},cx,av);document.head.append(st);fun.after(sec);
  let todas=[],at='',mandando=false,conf=0;
  const hora=s=>new Date(s).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  const ult=(a,f)=>{for(let i=a.length-1;i>=0;i--)if(f(a[i]))return a[i]};
  function desenha(){
    const g=new Map();todas.forEach(m=>{if(!g.has(m.chave))g.set(m.chave,[]);g.get(m.chave).push(m)});
    const cs=[...g].sort((a,b)=>a[1].at(-1).em<b[1].at(-1).em?1:-1),nome=ms=>(ult(ms,m=>m.nome)||{}).nome||ms[0].tel;
    lista.replaceChildren(...(cs.length?cs.map(([k,ms])=>{const u=ms.at(-1),b=el('button',{type:'button'},el('b',{textContent:nome(ms)}),el('small',{textContent:(u.dir==='out'?'Você: ':'')+u.texto.slice(0,70)}),el('small',{textContent:(u.dir==='in'?'Esperando resposta · ':'')+hora(u.em)}));b.setAttribute('aria-current',k===at);b.onclick=()=>{at=k;av.textContent='';cx.classList.add('ab');desenha()};return b}):[el('p',{className:'meta',textContent:'Nenhuma conversa ainda.',style:'padding:14px'})]));
    const ms=g.get(at);form.classList.toggle('hide',!ms);apaga.classList.toggle('hide',!ms);if(!ms){msgs.replaceChildren();tit.textContent='Escolha uma conversa';return}
    tit.textContent=nome(ms);msgs.replaceChildren(...ms.map(m=>el('p',{className:m.dir==='out'?'o'+(m.status==='falhou'?' f':''):''},m.texto,el('small',{textContent:hora(m.em)+(m.dir==='out'?' · '+(m.status==='falhou'?'NÃO ENTREGUE'+(m.erro?': '+m.erro:''):m.status):'')}))));
    const en=ult(ms,m=>m.dir==='in'),livre=en&&Date.now()-Date.parse(en.em)<864e5;tx.disabled=!livre;env.disabled=!livre||mandando;tx.placeholder=livre?'Escreva a resposta':'Passaram 24 horas da última mensagem do cliente';
    msgs.scrollTop=msgs.scrollHeight}
  async function carrega(){try{todas=await W.listar();desenha()}catch(e){av.textContent='Não foi possível carregar as conversas.'}}
  form.addEventListener('submit',async e=>{e.preventDefault();const t=tx.value.trim(),k=at;if(!t||mandando)return;mandando=true;env.disabled=true;av.textContent='Enviando…';
    try{const r=await W.enviar(k,t);tx.value='';av.textContent=(r&&r.aviso)||'Enviada.'}catch(x){av.textContent=x.message||'Não foi possível enviar.'}mandando=false;await carrega()});
  volta.onclick=()=>{at='';cx.classList.remove('ab');desenha()};
  apaga.onclick=async()=>{if(Date.now()-conf>5000){conf=Date.now();apaga.textContent='Toque de novo para apagar';setTimeout(()=>{apaga.textContent='Apagar conversa'},5000);return}conf=0;try{await W.apagar(at);at='';cx.classList.remove('ab');av.textContent='Conversa apagada.'}catch(e){av.textContent='Só o master pode apagar conversas.'}carrega()};
  const bt=el('button',{type:'button',id:'waTab'},'Conversas');bt.dataset.tab='tWa';bt.setAttribute('role','tab');bt.setAttribute('aria-selected','false');
  bt.addEventListener('click',()=>{document.querySelectorAll('.snav button').forEach(x=>{x.setAttribute('aria-selected',x===bt);const s=document.getElementById(x.dataset.tab);if(s)s.classList.toggle('hide',x!==bt)});sec.classList.remove('hide');document.getElementById('secT').textContent='Conversas';document.getElementById('sClose').click();carrega()});
  (nav.querySelector('[data-tab=tFunil]')||nav.lastElementChild).after(bt);
  W.ouvir(()=>{if(!sec.classList.contains('hide'))carrega()});
})();
