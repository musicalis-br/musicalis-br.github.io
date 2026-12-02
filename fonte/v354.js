/* ===================== V3.54 • SENHA DE RECUPERAÇÃO DO ALUNO =====================
   Ordem fixa para o aluno voltar a entrar, sem depender do professor:
   1) a senha de sempre (a mesma em todos os aparelhos)
   2) "Esqueci minha senha": código de 6 números no e-mail → nova senha
   3) SÓ se o código do e-mail não resolver: a SENHA DE RECUPERAÇÃO pessoal do aluno → nova senha
   - cada aluno tem a sua, diferente da senha e do código do Criador (que não valem aqui)
   - é gerada no aparelho do aluno e mostrada para ele anotar; a planilha guarda só a impressão (SHA-256)
   - usada uma vez, perde a validade: o app gera outra na hora e pede para anotar de novo
   - planilha v8 (ações rec_salvar e rec_usar) */
const REC_LIMPA=s=>(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
function recGerar(){const u=crypto.getRandomValues(new Uint8Array(16));let o='';for(const b of u)o+=B32[b&31];return o.match(/.{4}/g).join('-')}
const recImpressao=c=>sha256('musicalis-rec|'+REC_LIMPA(c));
function recAluno(){const u=curUser();return !!(u&&ACC.session&&!isOwner()&&u.role!=='owner'&&u.hash&&srvUrl())}
/* só mostra o cartão quando a planilha nova (v8) estiver no ar */
let REC_SRV=null;async function recSrvChecar(){if(REC_SRV!==null||!ACC.session||!srvUrl())return;REC_SRV=false;const j=await srvConta('conta_sal',{email:ACC.session});REC_SRV=j.status!=='off';if(REC_SRV&&['home','profile'].includes(page))render()}
function recPendente(){const u=curUser();return recAluno()&&!u.recOk}
let _recSalvando=false;
async function recSalvar(){const u=curUser(),e=ACC.session;if(!u||!u.recPend||_recSalvando)return;_recSalvando=true;
 try{const j=await srvConta('rec_salvar',{email:e,hash:u.hash,rec:await recImpressao(u.recPend)});
  if(j.status==='ok'){u.recOk=hojeISO();delete u.recPend;saveAcc();toast('Senha de recuperação guardada. Use só se o código do e-mail não funcionar.',5000);render();return}
  if(j.status==='nao'){contaSubir(e,true);toast('Preparando a sua conta… toque em "Já anotei" de novo daqui a alguns segundos.',5000);return}
  if(j.status==='senha'){toast('Sua senha foi trocada em outro aparelho. Saia e entre com a senha nova.',6000);return}
  toast('Sem conexão. Tente de novo.')}finally{_recSalvando=false}}
function recNova(){const u=curUser();if(!recAluno())return;u.recOk=null;u.recPend=recGerar();saveAcc();render()}
function recCartao(){const u=curUser();if(!u.recPend){u.recPend=recGerar();saveAcc()}const c=u.recPend,
 msg=`MUSICALIS • minha senha de recuperação\nE-mail: ${ACC.session}\nSenha de recuperação: ${c}\n(usar só se o código do e-mail não funcionar)`;
 return `<div class="card" id="rec-card" style="border:2px solid #d39b1f"><h3>🔑 Sua senha de recuperação</h3>
 <p class="sub">Anote num lugar seguro (papel, agenda ou WhatsApp para você mesmo). Ela só serve se um dia você esquecer a senha <b>e</b> o código do e-mail não chegar. Não passe para ninguém.</p>
 <div class="field" style="user-select:all;text-align:center;font-size:22px;font-weight:800;letter-spacing:2px">${c}</div>
 <div class="row" style="gap:6px"><button class="btn alt" onclick="copyTxt(${JSON.stringify(c).replace(/"/g,'&quot;')})">Copiar</button>
 <button class="btn" style="background:#1fa855;color:#fff" onclick="location.href='https://wa.me/?text='+encodeURIComponent(${JSON.stringify(msg).replace(/"/g,'&quot;')})">Guardar no meu WhatsApp</button></div>
 <button class="btn gold" onclick="recSalvar()">Já anotei, pode guardar</button></div>`}
/* mostra o cartão no Início e no Perfil até o aluno confirmar; no Perfil, opção de gerar outra */
{const a=render;render=function(){a();if(recAluno()&&REC_SRV===null)recSrvChecar();if(!recAluno()||!REC_SRV||!['home','profile'].includes(page)||$('#rec-card'))return;const alvo=document.querySelector('#app .card');if(!alvo)return;
 if(recPendente())alvo.insertAdjacentHTML('beforebegin',recCartao());
 else if(page==='profile')alvo.insertAdjacentHTML('beforebegin',`<div class="card" id="rec-card"><p class="tiny" style="margin:0">🔑 Senha de recuperação guardada em ${String(curUser().recOk||'').split('-').reverse().join('/')}. Perdeu o papel? <a href="#" onclick="recNova();return false" style="color:inherit;font-weight:700">Gerar uma nova</a></p></div>`)}}

/* ---------- 3º caminho: usar a senha de recuperação ---------- */
let RC={email:''};
function recUsarTela(){shell(`<div class="sub">CONTA</div><h1>Entrar com a senha de recuperação</h1>
 <div class="card"><p class="sub">Use este caminho só se o código do e-mail não chegou. Digite o e-mail da sua conta e a senha de recuperação que você anotou. Depois escolha uma senha nova.</p>
 <label>E-mail</label><input class="field" id="rc2-email" type="email" autocomplete="username" value="${limpaTxt(RC.email||NS.email||ACC.lastEmail||'',120)}">
 <label>Senha de recuperação</label><input class="field" id="rc2-cod" autocomplete="off" style="text-transform:uppercase" placeholder="XXXX-XXXX-XXXX-XXXX">
 <label>Nova senha</label><input class="field" id="rc2-p1" type="password" autocomplete="new-password" placeholder="mínimo 6 caracteres">
 <label>Repita a nova senha</label><input class="field" id="rc2-p2" type="password" autocomplete="new-password">
 <button class="btn gold" id="lg-go" onclick="recUsar()">Salvar nova senha e entrar</button><p class="sub" id="lg-msg"></p>
 <p class="tiny">Não tem a senha de recuperação? Fale com o professor pelo WhatsApp.</p></div>
 <button class="btn alt" onclick="RC={email:''};page='novasenha';render()">Voltar</button>`)}
async function recUsar(){const e=normEmail($('#rc2-email').value),c=REC_LIMPA($('#rc2-cod').value),p=$('#rc2-p1').value,p2=$('#rc2-p2').value;RC.email=e;
 if(!validEmail(e)){lgMsg('Digite um e-mail válido.');return}
 if(await ehCriadorEmail(e)){page='recuperar';render();return}
 if(c.length!==16){lgMsg('A senha de recuperação tem 16 letras e números (4 grupos de 4).');return}
 if(p.length<6){lgMsg('A senha precisa ter pelo menos 6 caracteres.');return}if(p!==p2){lgMsg('As senhas não conferem.');return}
 lgMsg('Conferindo…');const sal=hex(crypto.getRandomValues(new Uint8Array(16))),h=await pbkdf2(p,sal),j=await srvConta('rec_usar',{email:e,rec:await recImpressao(c),sal,hash:h});
 if(j.status!=='ok'){lgMsg({invalido:'Senha de recuperação incorreta. Confira as letras e números.',bloqueado:'Muitas tentativas erradas. Tente amanhã ou fale com o professor.',
  semrec:'Esta conta ainda não tem senha de recuperação. Fale com o professor pelo WhatsApp.',nao:'Não encontramos conta com esse e-mail. Confira o e-mail.'}[j.status]||'Sem conexão. Tente de novo.');return}
 contaLocal(e,sal,h,j);ACC.lastEmail=e;ACC.remember=true;const u=ACC.users[e];u.recOk=null;u.recPend=recGerar();saveAcc();RC={email:''};NS={etapa:'email',email:''};
 enterSession(e);await contaAplicarLic(e,j.licenca);page='home';toast('Senha nova salva! Anote a sua nova senha de recuperação 🎷',6000);render()}
/* o link para o 3º caminho só aparece depois de tentar o código do e-mail */
let _nsTentou=false;
function recLink(){if(page!=='novasenha'||!(NS.etapa==='codigo'||_nsTentou)||$('#lk-rec2'))return;const m=$('#lg-msg');
 m&&m.insertAdjacentHTML('afterend','<p class="tiny" style="text-align:center;margin:8px 0 0"><a id="lk-rec2" href="#" onclick="page=\'recaluno\';render();return false" style="color:inherit;font-weight:700">O código não chegou? Usar a minha senha de recuperação</a></p>')}
{const a=nsPedir;nsPedir=async function(){await a();_nsTentou=true;recLink()}}
{const a=render;render=function(){if(page==='recaluno'){recUsarTela();try{nav()}catch(e){}return}a();recLink()}}
