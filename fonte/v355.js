/* ===================== V3.55 • PLANOS CONFIRMADOS PELO PROFESSOR, EM QUALQUER APARELHO =====================
   Alunos com pagamento confirmado pelo Anderson recebem o plano sozinhos, mesmo sem link e mesmo se a planilha falhar.
   - a lista guarda só a impressão do e-mail (SHA-256) e a licença ASSINADA pela chave do Criador: não dá para inventar nem copiar para outro e-mail
   - ao entrar (ou abrir o app) com o e-mail certo, o plano é aplicado e vai para a conta na planilha
   - nunca rebaixa: quem já tem Vitalício não recebe parcelado
   - parcelado vale até a data da próxima parcela (regra do professor); depois do pagamento, entra a licença Vitalício */
const LIC_CONFIRMADAS={"a356f61a3f52b368b21dcb530c2a49e53509c2a85973fbec400960de75beec9a": "MUS2-V000000-WLBF-EP4A6TN3LDR5YWG5LZLPAR52NG28ADCEB6BPZ3LG5SZ2VJTHRUY2HRRW4LH57LY5RVYBJ5YBNMY53YSD42K2DM7K5EGVSLGFD5BB3WJ", "b506a0cdb04de84c583af0dc8f4a8f295cbc72772eb2c1526041d8b49f7bbd19": "MUS2-P261220-9ANN-DUQELYRNTV53J2KWJLHS4HJEH2LEQUX4FPGDUXMSXPC8L5MR97XNAUCNSAYJ7UBZH47HWSXGGDV3A57AW97FHFDCFARPEMGHADM4PVA"};
let _preT=0;
async function licConfirmada(){const e=ACC.session,u=curUser();if(!e||!u||isOwner()||u.role==='owner'||Date.now()-_preT<3000)return;_preT=Date.now();
 const lic=LIC_CONFIRMADAS[await sha256('musicalis-pre|'+e)];if(!lic||u.lic===lic)return;
 const nova=/^MUS2-V/.test(lic)?'vitalicio':'parcelado';if(u.plan==='vitalicio'&&nova!=='vitalicio')return;
 const tinha=u.plan;if(await contaAplicarLic(e,lic)){if(typeof contaSubir==='function')contaSubir(e,true);if(tinha!==u.plan){toast('Seu plano '+(PLANOS[u.plan]||u.plan)+' está liberado 🎷',4500);render()}}}
{const a=enterSession;enterSession=function(e){const r=a(e);setTimeout(licConfirmada,300);return r}}
setTimeout(licConfirmada,1500);
/* Regra do professor (02/12/2026): quem tem plano pago e ativo (Vitalício, parcelado em dia, Anual…) tem TODO o Básico e TODO o Intermediário
   liberados, sem precisar destravar módulo por módulo. O Avançado (e o Jazz) continua só com mais da metade do Intermediário ou com a prova. */
{const a=modUnlocked;modUnlocked=function(m){if(m&&!ehAvancado(m)&&!isOwner()&&planActive())return true;return a(m)}}
