/* CRM A.T AI · ponte entre o app e o Supabase (substitui o runtime do Claude) */
(function(){
  const C=window.CRM_CONFIG||{};const T=C.tenant;
  const ok=!!(C.supabaseUrl&&C.supabaseKey&&window.supabase);
  const sb=ok?window.supabase.createClient(C.supabaseUrl,C.supabaseKey,{auth:{persistSession:true,storageKey:'crmat-'+T}}):null;
  const subs=new Set();let uid=null;
  const refreshAll=()=>subs.forEach(s=>s.load());
  if(sb){sb.auth.getSession().then(({data})=>{uid=data.session?data.session.user.id:null;refreshAll()});
    sb.auth.onAuthStateChange((ev,s)=>{if(ev==='PASSWORD_RECOVERY')setTimeout(async()=>{const np=prompt('Crie a sua nova senha (mínimo 6 caracteres):');if(np&&np.length>=6){const r=await sb.auth.updateUser({password:np});alert(r.error?'Não foi possível salvar a senha.':'Senha alterada! Você já está conectado.')}},300);const n=s?s.user.id:null;if(n!==uid){uid=n;refreshAll()}});
    sb.channel('docs-'+T).on('postgres_changes',{event:'*',schema:'public',table:'docs',filter:'tenant=eq.'+T},p=>{const c=(p.new&&p.new.col)||(p.old&&p.old.col);subs.forEach(s=>{if(!c||s.col===c)s.load()})}).subscribe()}
  const rid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2)).replace(/-/g,'').slice(0,20);
  const snapOf=rows=>({docs:rows.map(r=>({id:r.id,data:()=>r.data})),size:rows.length,empty:!rows.length,metadata:{fromCache:false,hasPendingWrites:false}});
  const bump=col=>subs.forEach(s=>{if(s.col===col)s.load()});
  const cmp=(f,dir)=>(a,b)=>{const x=a.data[f],y=b.data[f];const r=x==null?-1:y==null?1:x<y?-1:x>y?1:0;return dir==='desc'?-r:r};
  function collection(col){const q={col,ord:null};
    const api={orderBy(f,d){q.ord=[f,d||'asc'];return api},
      onSnapshot(cb,err){const s={col,load:async()=>{try{const {data,error}=await sb.from('docs').select('id,data').eq('tenant',T).eq('col',col);if(error)throw error;let rows=data||[];if(q.ord)rows=rows.sort(cmp(q.ord[0],q.ord[1]));cb(snapOf(rows))}catch(e){console.error('CRMAT',col,e);err&&err(e)}}};subs.add(s);s.load();return ()=>subs.delete(s)},
      async add(d){const id=rid();const {error}=await sb.from('docs').insert({tenant:T,col,id,data:d});if(error)throw error;bump(col);return {id}},
      doc(id){return {
        async get(){const {data,error}=await sb.from('docs').select('data').eq('tenant',T).eq('col',col).eq('id',id).maybeSingle();if(error)throw error;return {exists:!!data,data:()=>data?data.data:undefined}},
        async set(d,o){let v=d;if(o&&o.merge){const g=await this.get();v={...(g.exists?g.data():{}),...d}}const {error}=await sb.from('docs').upsert({tenant:T,col,id,data:v,updated_at:new Date().toISOString()});if(error)throw error;bump(col)},
        async update(p){const g=await this.get();if(!g.exists)throw new Error('não encontrado');const v={...g.data()};for(const[k,val]of Object.entries(p)){if(val===undefined)delete v[k];else v[k]=val}const {error}=await sb.from('docs').update({data:v,updated_at:new Date().toISOString()}).eq('tenant',T).eq('col',col).eq('id',id);if(error)throw error;bump(col)},
        async delete(){const {error}=await sb.from('docs').delete().eq('tenant',T).eq('col',col).eq('id',id);if(error)throw error;bump(col)}}}};
    return api}
  const ext=f=>((f.name||'').match(/\.(\w{2,5})$/)||[,'bin'])[1].toLowerCase();
  const assets={async upload(f,o){const priv=o&&o.private,b=priv?'privado':'media',path=T+'/'+rid()+'.'+ext(f);
      const {error}=await sb.storage.from(b).upload(path,f,{contentType:f.type||undefined,upsert:false});if(error)throw error;
      if(priv)return {id:'priv:'+path,url:'',sizeBytes:f.size,contentType:f.type};
      const url=sb.storage.from(b).getPublicUrl(path).data.publicUrl;return {id:url,url,sizeBytes:f.size,contentType:f.type}},
    async delete(id){if(String(id).startsWith('priv:'))return sb.storage.from('privado').remove([id.slice(5)]);const m=String(id).split('/object/public/media/')[1];if(m)return sb.storage.from('media').remove([decodeURIComponent(m)])},
    async signed(id){if(!String(id).startsWith('priv:'))return id;const {data,error}=await sb.storage.from('privado').createSignedUrl(id.slice(5),300);if(error)throw error;return data.signedUrl}};
  const downloads={async save({filename,data}){const b=data instanceof Blob?data:new Blob([data],{type:/\.csv$/.test(filename)?'text/csv':/\.xml$/.test(filename)?'application/xml':/\.doc$/.test(filename)?'application/msword':'application/octet-stream'});
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}};
  const user={isOwner:async()=>false,canEdit:async()=>true};
  /* autenticação da equipe */
  const auth={
    ready:ok,
    async hasMaster(){const {data,error}=await sb.rpc('crm_has_master',{t:T});if(error)throw error;return !!data},
    uid:()=>uid,
    async sessionUid(){const {data}=await sb.auth.getSession();uid=data.session?data.session.user.id:null;return uid},
    async signIn(email,pw){const {data,error}=await sb.auth.signInWithPassword({email,password:pw});if(error)throw error;uid=data.user.id;refreshAll();return data.user.id},
    async signOut(){await sb.auth.signOut();uid=null;refreshAll()},
    async setupMaster(email,pw){let r=await sb.auth.signUp({email,password:pw});if(r.error&&/registered/i.test(r.error.message))r=await sb.auth.signInWithPassword({email,password:pw});if(r.error)throw r.error;
      if(!r.data.session){const s=await sb.auth.signInWithPassword({email,password:pw});if(s.error)throw new Error('Confirme o e-mail ou desligue a confirmação de e-mail no Supabase.')}
      const {data,error}=await sb.rpc('crm_claim_master',{t:T});if(error)throw error;if(!data)throw new Error('Este CRM já tem um master.');uid=(await sb.auth.getUser()).data.user.id;return uid},
    async addMember(email,pw,papel){const tmp=window.supabase.createClient(C.supabaseUrl,C.supabaseKey,{auth:{persistSession:false,autoRefreshToken:false,storageKey:'crmat-tmp'}});
      const r=await tmp.auth.signUp({email,password:pw});if(r.error)throw r.error;const u=r.data.user&&r.data.user.id;if(!u)throw new Error('Não foi possível criar o acesso.');
      const {error}=await sb.rpc('crm_add_member',{t:T,u,p:papel||'corretor'});if(error)throw error;return u},
    async setActive(u,a){const {error}=await sb.rpc('crm_set_active',{t:T,u,a});if(error)throw error},
    async sendReset(email){const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname+'#crm'});if(error)throw error},
    async changePassword(pw){const {error}=await sb.auth.updateUser({password:pw});if(error)throw error}
  };
  /* IA (fase 2): conversa com a função "ai" do Supabase e roda as ferramentas aqui no aparelho */
  async function sample(messages,o){o=o||{};const tools=o.tools||[];
    const td=tools.map(x=>({name:x.name,description:x.description||'',input_schema:x.inputSchema||{type:'object',properties:{}}}));
    const msgs=messages.map(m=>({role:m.role,content:m.content}));
    for(let i=0;i<8;i++){
      if(o.signal&&o.signal.aborted)throw Object.assign(new Error('cancelado'),{code:'aborted'});
      const {data,error}=await sb.functions.invoke('ai',{body:{t:T,messages:msgs,tools:td}});
      if(error){const st=error.context&&error.context.status;let m='';try{m=(await error.context.json()).erro}catch(e){}
        console.error('CRMAT ia',st,m||error);throw Object.assign(new Error(m||'IA indisponível'),{code:st===429?'rate_limited':st===403?'not_granted':'ai_error'})}
      const c=data.content||[];const uses=c.filter(b=>b.type==='tool_use');
      if(data.stop_reason!=='tool_use'||!uses.length){const text=c.filter(b=>b.type==='text').map(b=>b.text).join('');o.onText&&o.onText({text});return {text}}
      msgs.push({role:'assistant',content:c});
      const res=[];for(const u of uses){const tl=tools.find(x=>x.name===u.name);let r;
        try{r=tl?await tl.execute(u.input||{}):{erro:'ferramenta desconhecida'}}catch(e){r={erro:String(e&&e.message||e)}}
        res.push({type:'tool_result',tool_use_id:u.id,content:(typeof r==='string'?r:JSON.stringify(r??null)).slice(0,20000)})}
      msgs.push({role:'user',content:res})}
    return {text:'Não consegui concluir a resposta. Tente perguntar de outro jeito.'}}
  if(C.ai)document.body.classList.remove('noai');
  /* WhatsApp: lê direto do banco (só a equipe) e envia pela função "whatsapp" */
  const wa={async listar(){const {data,error}=await sb.from('wa_mensagens').select('chave,tel,nome,dir,texto,status,erro,em').eq('tenant',T).order('em',{ascending:false}).limit(1000);if(error)throw error;return (data||[]).reverse()},
    async enviar(chave,texto){const {data,error}=await sb.functions.invoke('whatsapp',{body:{t:T,chave,texto}});if(error){let m='';try{m=(await error.context.json()).erro}catch(e){}throw new Error(m||'Não foi possível enviar. Confira no WhatsApp antes de tentar de novo.')}return data},
    async apagar(chave){const {error}=await sb.rpc('wa_apagar',{t:T,p_chave:chave});if(error)throw error},
    ouvir(f){if(sb)sb.channel('wa-'+T).on('postgres_changes',{event:'*',schema:'public',table:'wa_mensagens',filter:'tenant=eq.'+T},f).subscribe()}};
  window.CRMAT={auth,assets,wa,config:C};
  window.claude={use:async n=>{if(!ok)return null;if(n==='db')return {collection};if(n==='assets')return uid?assets:assets;if(n==='downloads')return downloads;if(n==='user')return user;if(n==='sample')return C.ai?sample:null;return null}};
})();
