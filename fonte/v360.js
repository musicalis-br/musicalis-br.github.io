/* ===================== V3.60 • ALUNO PAGANTE ENTRA DIRETO EM QUALQUER APARELHO =====================
   Vídeo do tablet do Adão (04/12/2026): com e-mail e senha certos aparecia "Esta conta ainda não está neste endereço",
   o botão "Trazer do endereço antigo" mandava para lá e voltava, e "Esqueci minha senha" dava "Sem conexão".
   Agora: se o e-mail é de um aluno com pagamento confirmado (lista LIC_CONFIRMADAS), o app cria o acesso neste aparelho
   na hora, com o mesmo e-mail e a senha digitada, entra e aplica o plano — sem botão, sem endereço antigo.
   Os dados que faltarem (cidade, telefone…) o próprio app pede depois de entrar. */
async function pagoConfirmado(e){try{return !!LIC_CONFIRMADAS[await sha256('musicalis-pre|'+e)]}catch(x){return false}}
{const a=doLogin;doLogin=async function(){const e=normEmail(($('#lg-email')||{}).value||''),p=($('#lg-pass')||{}).value||'';await a();
 if(ACC.session===e||!validEmail(e)||p.length<6||ACC.users[e])return;const m=$('#lg-msg');
 if(!m||!/Conta não encontrada|ainda não está neste endereço/.test(m.textContent))return;
 if(await ehCriadorEmail(e)||!await pagoConfirmado(e))return;
 lgMsg('Preparando o seu acesso neste aparelho…');['lg-antigo','lg-primeira'].forEach(id=>{const x=document.getElementById(id);if(x){const n=x.nextElementSibling;x.remove();if(n&&n.classList.contains('tiny'))n.remove()}});
 const sal=hex(crypto.getRandomValues(new Uint8Array(16)));ACC.users[e]={salt:sal,hash:await pbkdf2(p,sal),role:'aluno',plan:'gratuito',exp:null,created:hojeISO()};
 ACC.lastEmail=e;ACC.remember=!!(($('#lg-remember')||{checked:true}).checked);saveAcc();enterSession(e);await licConfirmada();salvarCredencial(e,p);
 if(typeof contaSubir==='function')contaSubir(e,true);page='home';render();toast('Bem-vindo! Seu plano está liberado neste aparelho 🎷',5000)}}
/* "Esqueci minha senha" sem a planilha no ar: explica o caminho em vez de só "Sem conexão" */
{const a=nsPedir;nsPedir=async function(){await a();const m=$('#lg-msg');if(m&&/Sem conexão/.test(m.textContent))
 m.textContent='O envio do código pelo e-mail está em manutenção. Volte, digite o seu e-mail e a sua senha e toque em Entrar: o acesso é criado neste aparelho.'}}
