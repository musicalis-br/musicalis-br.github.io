/* ===================== V3.59 • SALVAR SENHA DO JEITO CERTO + PRIMEIRA VEZ NO APARELHO =====================
   No tablet do Adão o navegador tinha guardado o E-MAIL no campo da SENHA: toda vez pedia e-mail e senha e não entrava.
   - campos com nome e tipo certos para o gerenciador de senhas (usuário = e-mail, senha = senha)
   - depois de entrar ou criar a conta, o app pede ao navegador para SALVAR a senha certa (substitui a errada)
   - se a senha preenchida for um e-mail, o app corrige: põe no campo de e-mail e pede a senha
   - "Conta não encontrada neste aparelho": botão para criar o acesso neste aparelho com o mesmo e-mail e senha (o plano entra sozinho) */
function salvarCredencial(e,p){try{if(!e||!p||!window.PasswordCredential||!navigator.credentials)return;const u=ACC.users[e]||{};
 navigator.credentials.store(new PasswordCredential({id:e,password:p,name:u.nome||u.name||e})).catch(()=>{})}catch(x){}}
function lgCampos(){const em=$('#lg-email'),ps=$('#lg-pass'),p2=$('#lg-pass2');if(em){em.name='username';em.setAttribute('autocomplete','username');em.setAttribute('autocapitalize','none')}
 if(ps){ps.name='password'}if(p2){p2.name='password2'}}
{const a=render;render=function(){a();if(page==='login')lgCampos()}}
{const a=doLogin;doLogin=async function(){const em=$('#lg-email'),ps=$('#lg-pass');let e=normEmail((em||{}).value||''),p=(ps||{}).value||'';
 if(p.includes('@')&&(!e||normEmail(p)===e)&&validEmail(normEmail(p))){em.value=normEmail(p);ps.value='';ps.focus();
  lgMsg('O navegador tinha guardado o e-mail no lugar da senha. Digite a sua SENHA e toque em Entrar. Quando ele perguntar, toque em "Salvar".');return}
 await a();if(ACC.session===e){salvarCredencial(e,p);return}
 const m=$('#lg-msg');if(m&&/Conta não encontrada|ainda não está neste endereço/.test(m.textContent)&&!$('#lg-primeira')){
  m.insertAdjacentHTML('afterend',`<button class="btn gold" id="lg-primeira" style="margin-top:8px">Primeira vez neste aparelho: criar o acesso com este e-mail</button><p class="tiny">Use o mesmo e-mail e a mesma senha dos outros aparelhos. O seu plano entra sozinho.</p>`);
  $('#lg-primeira').onclick=()=>{const ee=e,pp=p;authMode='criar';page='login';render();setTimeout(()=>{const f=$('#lg-email');if(f)f.value=ee;if($('#lg-pass'))$('#lg-pass').value=pp;if($('#lg-pass2'))$('#lg-pass2').value=pp;
   lgMsg('Confira nome e telefone e toque em Criar conta.')},60)}}}}
{const a=doSignup;doSignup=async function(){const e=normEmail(($('#lg-email')||{}).value||''),p=($('#lg-pass')||{}).value||'';await a();
 setTimeout(()=>{if(ACC.session===e)salvarCredencial(e,p)},1500)}}
