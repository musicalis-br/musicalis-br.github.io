/* ===================== V3.51 • CONFIRMAÇÃO DE PAGAMENTO PELO PROFESSOR =====================
   O aluno envia o comprovante pelo WhatsApp com um link #confirmar=… (confirma.js, nas páginas de pagamento).
   Só na conta do Criador o link abre a tela "Confirmar pagamento": ele confere o comprovante e, num toque,
   o app gera o acesso certo (plano, parcelado até a próxima parcela ou o plano completo) e a mensagem pronta. */
const PLANO_NOME={mensal:'Mensal',trimestral:'Trimestral',semestral:'Semestral',anual:'Anual',vitalicio:'Vitalício',escola:'Professor/Escola'};
let CONF=null,CONF_RES=null;
function confLer(){try{const t=sessionStorage.getItem('mus_conf');if(!t)return null;const j=JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g,'+').replace(/_/g,'/')))));
 const ok=['plano','parcela','ebook'].includes(j.k);if(!ok)return null;
 return {id:/^[a-z0-9]{8,24}$/.test(j.id||'')?j.id:'',c:limpaTxt(j.c,60),k:j.k,p:PLANO_NOME[j.p]?j.p:'',prod:limpaTxt(j.prod,80),v:limpaTxt(j.v,20),i:Math.max(1,Math.min(24,+j.i||1)),tot:Math.max(1,Math.min(24,+j.tot||1)),
  prox:/^\d{4}-\d{2}-\d{2}$/.test(j.prox||'')?j.prox:'',n:limpaTxt(j.n,80),e:normEmail(limpaTxt(j.e,120)),t:String(j.t||'').replace(/\D/g,'').slice(0,13),dt:/^\d{4}-\d{2}-\d{2}$/.test(j.dt||'')?j.dt:''}}catch(e){return null}}
(function(){const h=location.hash;if(h.indexOf('#confirmar=')===0){try{sessionStorage.setItem('mus_conf',h.slice(11))}catch(e){}history.replaceState(null,'',location.pathname+location.search)}})();
const confDono=()=>!!ACC.session&&(isOwner()||(typeof jzCriador==='function'&&jzCriador()));
function confWa(t,msg){const n=t?(t.length<=11?'55'+t:t):'';return 'https://wa.me/'+n+'?text='+encodeURIComponent(msg)}
function confirmar(){const d=CONF;if(!d){go('painel');return}
 const linha=(a,b)=>`<tr><td class="tiny" style="padding:4px 8px 4px 0;vertical-align:top">${a}</td><td><b>${b}</b></td></tr>`;
 const acesso=d.k==='ebook'?'Nenhum (é um e-book: envie o PDF)':d.k==='plano'?`Plano ${PLANO_NOME[d.p]||d.p}`:(d.prox&&d.i<d.tot?`Parcelado, liberado até ${brData(d.prox)} (próxima parcela)`:`${PLANO_NOME[d.p]||'Vitalício'} completo (última parcela)`);
 let res='';if(CONF_RES){res=`<div class="card" style="border:2px solid ${CONF_RES.ok?'#1f9d55':'#d39b1f'}"><h3>${CONF_RES.ok?'✅ Pagamento confirmado':'❌ Marcado como não recebido'}</h3>
  <textarea id="conf-msg" rows="9" style="width:100%;box-sizing:border-box;border-radius:10px;padding:10px;font-size:15px;font-family:inherit">${CONF_RES.msg}</textarea>
  <a class="btn" style="text-decoration:none;display:flex;justify-content:center;background:#25d366;color:#fff" target="_blank" rel="noopener" href="${confWa(d.t,CONF_RES.msg)}">Enviar para ${primeiroNome(d.n)||'o aluno'} no WhatsApp</a>
  <button class="btn alt" onclick="copyTxt(document.getElementById('conf-msg').value)">Copiar mensagem</button>
  <button class="btn alt" onclick="CONF=null;CONF_RES=null;try{sessionStorage.removeItem('mus_conf')}catch(e){}go('painel')">Concluir</button></div>`}
 document.getElementById('app').innerHTML=`<div class="wrap"><div class="top"></div><h1>💰 Confirmar pagamento</h1>
 <div class="card"><table style="border-collapse:collapse;width:100%">${linha('Aluno',d.n)}${linha('E-mail do app',d.e)}${linha('WhatsApp',d.t||'—')}${linha('Cidade',d.c||'—')}${linha('Produto',d.prod)}${linha('Valor',d.v+(d.tot>1?` • ${d.i}ª de ${d.tot} parcelas`:''))}${linha('Informado em',brData(d.dt))}${linha('Acesso que será gerado',acesso)}</table></div>
 ${CONF_RES?'':`<div class="card" style="border:2px solid #d39b1f"><p class="sub" style="margin:0">Antes de confirmar, abra o comprovante no WhatsApp e confira: <b>valor ${d.v}</b>, destinatário <b>Anderson Alves</b> (chave (51) 98416-8848) e a data. Só confirme se o dinheiro entrou.</p></div>
 <button class="btn gold" onclick="confOk()">✅ Confirmar e gerar acesso</button><button class="btn alt" onclick="confNao()">❌ Não recebi esse pagamento</button>`}
 ${res}</div>`}
async function confOk(){const d=CONF,pn=primeiroNome(d.n)||'';let code=null,msg;
 try{if(d.k==='plano')code=await makeLicense(d.e,d.p);else if(d.k==='parcela')code=(d.prox&&d.i<d.tot)?await makeLicense(d.e,'parcelado',0,d.prox):await makeLicense(d.e,d.p||'vitalicio')}
 catch(x){toast(x.message||'Não consegui gerar o código');go('chave');return}
 const plano=PLANO_NOME[d.p]||'Vitalício',link=code?linkAtiv(code):'';
 if(d.k==='ebook')msg=`Pagamento confirmado, ${pn}! 🎷 Obrigado pela compra do ${d.prod}.\n\nSegue o seu PDF logo abaixo. Bons estudos!\n\nKenny Anderson • MUSICALIS`;
 else if(d.k==='parcela'&&d.prox&&d.i<d.tot)msg=`Pagamento confirmado, ${pn}! 🎷 Recebi a ${d.i}ª parcela (${d.v}).\n\nSeu MUSICALIS está liberado até ${brData(d.prox)}, data da próxima parcela.\n\n1) Toque no link abaixo\n2) Entre com o e-mail ${d.e} (ou crie a conta com esse e-mail)\n3) Pronto: o acesso é ativado\n\n${link}\n\nKenny Anderson • MUSICALIS`;
 else msg=`Pagamento confirmado, ${pn}! 🎷 ${d.k==='parcela'?'Recebi a última parcela: seu MUSICALIS '+plano+' está completo! 🎉':'Seu MUSICALIS '+plano+' está liberado.'}\n\n1) Toque no link abaixo\n2) Entre com o e-mail ${d.e} (ou crie a conta com esse e-mail)\n3) Pronto: o plano é ativado\n\n${link}\n\nKenny Anderson • MUSICALIS`;
 ACC.cfg.sales=ACC.cfg.sales||[];if(code)ACC.cfg.sales.push({email:d.e,plan:d.k==='parcela'&&d.prox&&d.i<d.tot?'parcelado':d.p,code,ate:d.prox||'',date:new Date().toLocaleDateString('pt-BR')});
 ACC.cfg.confirmados=(ACC.cfg.confirmados||[]).concat([{q:new Date().toISOString().slice(0,10),n:d.n,e:d.e,prod:d.prod,v:d.v,par:d.tot>1?d.i+'/'+d.tot:'',st:'confirmado'}]).slice(-60);saveAcc();
 CONF_RES={ok:true,msg};pagStatusSrv(d,'pago');confirmar()}
function confNao(){const d=CONF,pn=primeiroNome(d.n)||'';
 const msg=`Olá, ${pn}! Ainda não localizei o seu Pix de ${d.v}. Pode conferir no app do banco se ele foi concluído e me mandar o comprovante de novo? Assim que aparecer, eu libero na hora. 🎷\n\nKenny Anderson • MUSICALIS`;
 ACC.cfg.confirmados=(ACC.cfg.confirmados||[]).concat([{q:new Date().toISOString().slice(0,10),n:d.n,e:d.e,prod:d.prod,v:d.v,par:d.tot>1?d.i+'/'+d.tot:'',st:'não recebido'}]).slice(-60);saveAcc();
 CONF_RES={ok:false,msg};pagStatusSrv(d,'nao');confirmar()}
function cardConfirmados(){const L=(ACC.cfg.confirmados||[]).slice().reverse().slice(0,15);
 return `<div class="card" id="card-confirmados"><h3>💰 Pagamentos avaliados</h3><p class="sub" style="margin:0 0 8px">Quando um aluno envia o comprovante, a mensagem dele traz um link. Toque nele aqui no seu aparelho para conferir e confirmar.</p>
 ${L.length?`<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:14px"><tr><th align="left">Data</th><th align="left">Aluno</th><th align="left">Produto</th><th align="left">Valor</th><th align="left">Situação</th></tr>${L.map(x=>`<tr><td>${brData(x.q)}</td><td>${limpaTxt(x.n,40)}</td><td>${limpaTxt(x.prod,40)}${x.par?' • '+x.par:''}</td><td>${limpaTxt(x.v,20)}</td><td>${x.st==='confirmado'?'✅':'❌'} ${x.st}</td></tr>`).join('')}</table></div>`:'<p class="tiny">Nenhum pagamento avaliado ainda.</p>'}</div>`}
{const a=render;render=function(){
 if(ACC.session&&!CONF&&sessionStorage.getItem('mus_conf')){if(confDono()){CONF=confLer();CONF_RES=null;if(CONF)page='confirmar';else{try{sessionStorage.removeItem('mus_conf')}catch(e){}}}
}
 if(ACC.session&&page==='confirmar'&&confDono()){confirmar();try{nav()}catch(e){}return}
 a();if(page==='painel'&&isOwner()&&!document.getElementById('card-confirmados')){const c=document.getElementById('card-aparelhos')||document.getElementById('card-especial')||document.querySelector('#app .card');c&&c.insertAdjacentHTML('afterend',cardConfirmados())}}}
/* criador por e-mail confirma depois que a verificação assíncrona termina */
function confChecar(){if(!ACC.session||CONF||!sessionStorage.getItem('mus_conf'))return;if(confDono()){render();return}try{sessionStorage.removeItem('mus_conf')}catch(e){}toast('Este link é só para o professor.')}
setTimeout(confChecar,1800);

/* ---------- planilha: situação do pagamento e tabela completa no Painel (planilha v7) ---------- */
async function pagStatusSrv(d,st){const tok=ACC.cfg.srvToken;if(!tok||!srvUrl()||!d.id)return;
 const j=await srvConta('pag_status',{token:tok,id:d.id,status:st,email:d.e,nome:d.n,whatsapp:d.t,cidade:d.c,k:d.k,plano:d.p,prod:d.prod,valor:d.v,i:d.i,tot:d.tot,prox:d.prox});
 if(j&&j.promocao&&CONF_RES&&st==='pago'){CONF_RES.promo=j.promocao+' • encontro presencial: '+(j.presencial||'—');
  const t=document.getElementById('conf-msg');if(t&&!/Promoção de lançamento/.test(t.value)){t.value=t.value.replace('\n\nKenny Anderson','\n\n🎁 Você está na Promoção de lançamento: acompanhamento semanal online durante 2027'+(/^Sim/.test(j.presencial||'')?' e 1 encontro presencial por mês em Porto Alegre':'')+'. Em breve te passo as datas!\n\nKenny Anderson');CONF_RES.msg=t.value}}}
let PAGS=null,PAGF='todos';
async function pagCarregar(){const tok=ACC.cfg.srvToken;if(!tok||!srvUrl()){PAGS={erro:'sem'};return}const j=await srvConta('pag_lista',{token:tok},25000);PAGS=j&&j.lista?j:{erro:'off'}}
function pagTabela(){if(PAGS===null){pagCarregar().then(()=>{if(page==='pagamentos')render()});return '<p class="sub">Carregando a planilha…</p>'}
 if(PAGS.erro)return `<p class="sub">${PAGS.erro==='sem'?'Entre como Criador com a senha do cofre neste aparelho para ver a planilha.':'A planilha ainda não respondeu. Confira se a versão 7 do Apps Script foi implantada.'}</p>`;
 const F={todos:()=>true,pendentes:x=>/Comprovante|A vencer|Atrasado/.test(x.situacao),pagos:x=>x.situacao==='Pago',promo:x=>!!x.promocao};
 const L=PAGS.lista.filter(F[PAGF]),cor={'Pago':'#1f9d55','Comprovante enviado':'#d39b1f','A vencer':'#3b82f6','Atrasado':'#e0464b','Não recebido':'#e0464b'};
 const tot=PAGS.lista.filter(x=>x.situacao==='Pago').reduce((s,x)=>s+(parseFloat(String(x.valor).replace(/[^\d,]/g,'').replace(',','.'))||0),0);
 const ch=(v,l)=>`<button class="chip ${PAGF===v?'on':''}" onclick="PAGF='${v}';render()">${l}</button>`;
 return `<div class="card"><p style="margin:0">Recebido (pagos): <b>R$ ${tot.toFixed(2).replace('.',',')}</b> • Pendentes: <b>${PAGS.lista.filter(F.pendentes).length}</b> • Promoção: <b>${PAGS.promo.usadas}/${PAGS.promo.vagas}</b> vagas (até ${brData(PAGS.promo.fim)})</p></div>
 <div class="chips">${ch('todos','Todos')}${ch('pendentes','Pendentes')}${ch('pagos','Pagos')}${ch('promo','🎁 Promoção')}</div>
 <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:14px"><tr><th align="left">Data</th><th align="left">Aluno</th><th align="left">Plano</th><th align="left">Condição</th><th align="left">Valor</th><th align="left">Situação</th><th align="left">Vence</th><th align="left">Promoção</th></tr>
 ${L.map(x=>`<tr style="border-top:1px solid rgba(255,255,255,.12)"><td>${x.data?brData(x.data):'—'}</td><td>${limpaTxt(x.aluno,40)}<br><span class="tiny">${limpaTxt(x.cidade||'',30)}</span></td><td>${limpaTxt(PLANO_NOME[x.plano]||x.produto||'',30)}</td><td>${limpaTxt(x.condicao,20)}${x.parcela?' • '+limpaTxt(x.parcela,6):''}</td><td>${limpaTxt(x.valor,14)}</td><td><b style="color:${cor[x.situacao]||'inherit'}">${limpaTxt(x.situacao,22)}</b></td><td>${x.vencimento?brData(x.vencimento):'—'}</td><td>${x.promocao?'🎁 '+(/^Sim/.test(x.presencial||'')?'presencial + online':'online'):'—'}</td></tr>`).join('')||'<tr><td colspan="8" class="tiny">Nenhum pagamento neste filtro.</td></tr>'}</table></div>
 <button class="btn alt" onclick="PAGS=null;render()">Atualizar</button>`}
function pagamentos(){shell(`<div class="sub">CRIADOR</div><h1>📊 Pagamentos</h1><p class="sub">Tudo o que chega pelos links de pagamento: à vista, parcelas, planos e a promoção de lançamento. A mesma tabela fica na planilha, aba Pagamentos.</p>${pagTabela()}<button class="btn alt" onclick="go('painel')">Voltar ao Painel</button>`)}
{const a=render;render=function(){if(page==='pagamentos'&&isOwner()){pagamentos();try{nav()}catch(e){}return}a();
 if(page==='painel'&&isOwner()){const c=document.getElementById('card-confirmados');if(c&&!document.getElementById('bt-pags'))c.insertAdjacentHTML('beforeend','<button class="btn gold" id="bt-pags" onclick="PAGS=null;go(\'pagamentos\')">📊 Ver a tabela de pagamentos</button>')}}}
