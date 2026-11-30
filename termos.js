/* MUSICALIS • aceite obrigatório dos Termos de Uso antes de qualquer pagamento (versão 1, 30/11/2026).
   Cobre a página do Pix até o aluno marcar "Li e aceito"; guarda o aceite neste aparelho e o envia junto com o comprovante. */
(function(){
var V='v1-2026-11-30',K='mus_termos';
function aceito(){try{return localStorage.getItem(K)===V}catch(e){return false}}
window.musTermosAceite=function(){return aceito()?V:''};
function raiz(){var s=document.currentScript||[].slice.call(document.scripts).filter(function(x){return /termos\.js/.test(x.src)})[0];return s?s.src.replace(/termos\.js.*$/,''):'/'}
var R=raiz();
window.musTermos=function(depois){
 if(aceito()){depois&&depois();return}
 var old=document.getElementById('mt-modal');if(old)old.remove();
 var li=function(t){return '<li style="margin:6px 0">'+t+'</li>'};
 document.body.insertAdjacentHTML('beforeend','<div id="mt-modal" style="position:fixed;inset:0;background:rgba(3,10,22,.92);z-index:10000;display:flex;align-items:center;justify-content:center;padding:14px"><div style="background:#0f2240;border:2px solid #f0b33a;border-radius:16px;padding:18px;max-width:480px;width:100%;max-height:92vh;overflow:auto;color:#fff;font:15px/1.45 system-ui,sans-serif;text-align:left">'
 +'<b style="font-size:20px">📜 Antes de pagar, leia os termos</b><p style="margin:6px 0 4px;color:#c9d6e8">Resumo das condições de uso do MUSICALIS:</p><ol style="padding-left:20px;margin:0">'
 +li('<b>Conta pessoal:</b> vale em até 3 aparelhos seus (celular, tablet e computador). Não pode ser usada por outras pessoas.')
 +li('<b>Liberação:</b> o acesso é liberado depois que o professor confere o seu comprovante. Parcelado: o acesso vale até a data da próxima parcela.')
 +li('<b>Níveis:</b> pagar não pula etapas. O Avançado e o Jazz abrem com mais da metade do Intermediário ou passando na prova de liberação.')
 +li('<b>Devolução:</b> você pode desistir em até 7 dias do pagamento e receber tudo de volta. Depois disso, não há devolução por falta de uso, por não saber usar ou por achar difícil.')
 +li('<b>Conteúdo protegido:</b> partituras e exercícios são só para você. Compartilhar leva ao bloqueio sem devolução.')
 +li('<b>Seus dados</b> são usados só para o seu acesso e acompanhamento.')
 +'</ol><a href="'+R+'termos/" target="_blank" rel="noopener" style="display:block;margin:10px 0;color:#f0b33a;font-weight:800">Ler os Termos de Uso completos ↗</a>'
 +'<label style="display:flex;gap:10px;align-items:flex-start;background:#13304f;border-radius:12px;padding:10px;margin:6px 0"><input type="checkbox" id="mt-ok" style="width:24px;height:24px;flex:none;margin-top:2px"><span><b>Li e aceito</b> os Termos e Condições de Uso do MUSICALIS.</span></label>'
 +'<p id="mt-err" style="color:#ff9b9b;min-height:18px;margin:4px 0;font-size:14px"></p>'
 +'<button id="mt-go" style="display:block;width:100%;padding:15px;border-radius:12px;border:0;font-size:17px;font-weight:800;background:#e8ad28;color:#10151f;cursor:pointer">Aceito e quero continuar</button>'
 +'<a href="'+R+'" style="display:block;text-align:center;margin-top:10px;color:#c9d6e8">Voltar sem pagar</a></div></div>');
 document.getElementById('mt-go').onclick=function(){if(!document.getElementById('mt-ok').checked){document.getElementById('mt-err').textContent='Marque "Li e aceito" para continuar.';return}
  try{localStorage.setItem(K,V);localStorage.setItem(K+'_em',new Date().toISOString())}catch(e){}document.getElementById('mt-modal').remove();depois&&depois()};
};
/* página de pagamento (tem QR Code Pix): só mostra depois do aceite */
function travar(){if(aceito())return;if(document.querySelector('img.qr,[data-pix]'))musTermos()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',travar);else travar();
})();
