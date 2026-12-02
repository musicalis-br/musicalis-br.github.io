/* ===================== V3.56 • TRAZER O PROGRESSO DO ENDEREÇO ANTIGO (COMPACTADO) =====================
   O endereço antigo (aap29.github.io/prospectarion/musicalis) agora manda o progresso COMPACTADO (#migrarz=…),
   porque o link gigante (#migrar=…) não abria no app instalado do Android e o botão "Levar meu progresso" parecia não fazer nada.
   Aqui o app novo descompacta e recebe como antes: conta, práticas e selos. */
async function gunzipB64u(t){t=t.replace(/-/g,'+').replace(/_/g,'/');while(t.length%4)t+='=';const bin=atob(t),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
 const ds=new DecompressionStream('gzip'),w=ds.writable.getWriter();w.write(u);w.close();return await new Response(ds.readable).text()}
(function(){const h=location.hash||'';if(!h.startsWith('#migrarz='))return;const z=h.slice(9);history.replaceState(null,'',location.pathname+location.search);
 const vai=async()=>{try{const json=await gunzipB64u(decodeURIComponent(z));window.__migrar=b64uEnc(json);receberMigracao()}catch(e){toast('Não consegui ler o progresso do app antigo. Use Perfil → Backup.',6000)}};
 if(document.readyState==='complete')setTimeout(vai,900);else addEventListener('load',()=>setTimeout(vai,900))})();
