import asyncio,os
from playwright.async_api import async_playwright
from protecao import proteger
NOVO='file://'+os.path.abspath('../../app/index.html')
VELHO='file:///home/claude/prospectarion/musicalis/app/index.html'
R=[];ok=lambda n,c,i='':R.append(('✓' if c else '✗',n,i))
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch();proteger(b)
  c=await b.new_context(viewport={'width':412,'height':915});pg=await c.new_page();err=[];pg.on('pageerror',lambda x:err.append(str(x)))
  await pg.goto(VELHO);await pg.wait_for_timeout(800)
  await pg.evaluate("""(async()=>{const e='aluno.velho@x.com',s=hex(crypto.getRandomValues(new Uint8Array(16)));ACC.users[e]={salt:s,hash:await pbkdf2('abc123',s),role:'aluno',plan:'gratuito',exp:null,nome:'Aluno Velho',name:'Aluno Velho',tel:'51999998888',cidade:'Canoas',uf:'RS'};saveAcc();enterSession(e);
   S.reps=S.reps||{};for(let i=0;i<40;i++)S.reps['ex'+i]=3;S.seals={'Básico B1':1};S.fotoPerfil='data:image/jpeg;base64,'+'A'.repeat(300000);save();window.abrirNoNavegador=u=>{window.__url=u}})()""")
  await pg.click('#mudanca-dados');await pg.wait_for_timeout(1500)
  url=await pg.evaluate("window.__url||''")
  ok('Antigo: botão gera link compactado',url.startswith('https://musicalis-br.github.io/app/#migrarz=') and len(url)<61000,str(len(url)))
  ok('Antigo: sem erros JS',not err,str(err[:2]))
  c2=await b.new_context(viewport={'width':412,'height':915});p2=await c2.new_page();e2=[];p2.on('pageerror',lambda x:e2.append(str(x)))
  await p2.goto(NOVO+url[url.index('#'):]);await p2.wait_for_timeout(3500)
  info=await p2.evaluate("({s:ACC.session,reps:Object.keys(S.reps||{}).length,selos:Object.keys(S.seals||{}).length,pg:page})")
  ok('Novo: entra com a conta do antigo',info['s']=='aluno.velho@x.com',str(info))
  ok('Novo: práticas e selos trazidos',info['reps']>=40 and info['selos']>=1,str(info))
  ok('Novo: sem erros JS',not e2,str(e2[:2]))
  await b.close()
asyncio.run(main())
for r in R:print(*r)
print('FALHAS:',sum(1 for r in R if r[0]=='✗'))
