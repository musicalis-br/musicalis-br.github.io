/* ===================== V3.57 • O CRIADOR NUNCA É TRATADO COMO ALUNO =====================
   Regra do Anderson (02/12/2026): os e-mails do Criador (todos os 6 do cofre) não seguem nenhuma regra de aluno
   (teste grátis, plano, parcelas, Avançado travado, limite de aparelhos). Eles sempre entram como CRIADOR.
   - trazer o progresso do endereço antigo com um e-mail do Criador não cria mais conta de aluno: pede a senha do Criador
     e, depois de entrar, junta o progresso na conta de Criador
   - se um aparelho ficou com uma conta de aluno num e-mail do Criador, o app sai dela e abre a entrada do Criador
   (a senha do Criador continua obrigatória: sem ela, ninguém vira Criador só digitando o seu e-mail) */
const MIG_CRI='musicalis_mig_criador';
function criadorPedeSenha(e,msg){ACC.session=null;ACC.lastEmail=e;saveAcc();authMode='entrar';page='login';render();
 setTimeout(()=>{const f=$('#lg-email');if(f)f.value=e;lgMsg(msg||'Este é um e-mail do Criador. Digite a senha do Criador para entrar com acesso total.')},50)}
{const a=receberMigracao;receberMigracao=function(){const t=window.__migrar;if(!t)return a();let j=null;try{j=JSON.parse(b64uDec(t))}catch(e){return a()}
 const e=j&&j.conta&&normEmail(j.conta.email||'');if(!e)return a();
 ehCriadorEmail(e).then(cri=>{if(!cri)return a();window.__migrar=null;try{if(j.backup)localStorage.setItem(MIG_CRI,JSON.stringify({e,b:j.backup}))}catch(x){}
  if(ACC.session===e&&isOwner())return criadorJuntar();criadorPedeSenha(e,'Você é o Criador: digite a senha do Criador. Seu progresso do endereço antigo entra logo depois.')})}}
function criadorJuntar(){let p=null;try{p=JSON.parse(localStorage.getItem(MIG_CRI))}catch(x){}if(!p||p.e!==ACC.session||!isOwner())return;
 try{localStorage.removeItem(MIG_CRI);const r=mesclarProgresso(p.b);toast(`Progresso do endereço antigo trazido: ${r.praticas} práticas, ${r.selos} selos ✅`,5000);render()}catch(x){}}
{const a=enterSession;enterSession=function(e){const r=a(e);setTimeout(()=>{if(isOwner())criadorJuntar();else criadorConferir()},400);return r}}
/* conta de aluno num e-mail do Criador (feita antes desta versão): sai e pede a senha do Criador */
let _criConf=0;async function criadorConferir(){const e=ACC.session;if(!e||isOwner())return;
 for(let i=0;i<30&&!window.__chaveLida;i++)await new Promise(r=>setTimeout(r,100));if(ACC.session!==e||isOwner())return;
 if(!await ehCriadorEmail(e))return;const u=ACC.users[e];if(u&&u.role!=='owner'){u.plan='gratuito';u.exp=null}criadorPedeSenha(e)}
setTimeout(criadorConferir,1200);
