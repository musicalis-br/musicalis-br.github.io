import asyncio,os
from playwright.async_api import async_playwright
from protecao import proteger
F='file://'+os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','app','index.html'))
R=[];ok=lambda n,c,i='':R.append(('✓' if c else '✗',n,i))
async def conta(b,email):
 c=await b.new_context(viewport={'width':412,'height':915});pg=await c.new_page();err=[];pg.on('pageerror',lambda x:err.append(str(x)))
 await pg.goto(F);await pg.wait_for_timeout(600)
 await pg.evaluate("""(async(e)=>{const s=hex(crypto.getRandomValues(new Uint8Array(16)));ACC.users[e]={salt:s,hash:await pbkdf2('abc123',s),role:'aluno',plan:'teste',exp:'2026-12-05',nome:'Aluno Teste',name:'Aluno Teste',tel:'51999998888',cidade:'Canoas',uf:'RS',cadOk:true};saveAcc();enterSession(e)})(arguments[0])""".replace('arguments[0]',repr(email)))
 await pg.wait_for_timeout(2500)
 info=await pg.evaluate("""(()=>{const u=curUser();const bas=EXS.filter(e=>!e.custom&&/^Básico/.test(e.lv||'')),inter=EXS.filter(e=>!e.custom&&/^Intermediário/.test(e.lv||''));
  const av=modules().filter(m=>/^Avançado/.test(m.name));return {plan:u.plan,exp:u.exp,bas:bas.length&&bas.every(e=>canAccess(e.id)),inter:inter.length&&inter.every(e=>canAccess(e.id)),av:av.length?modUnlocked(av[1]||av[0]):null,aviso:/teste grátis/.test(document.body.innerText)}})()""")
 return info,err,pg
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch();proteger(b)
  i,e,_=await conta(b,'adaojairdossantossantos@gmail.com')
  ok('Adão: Vitalício aplicado sozinho',i['plan']=='vitalicio',str(i))
  ok('Adão: Básico e Intermediário liberados',i['bas'] and i['inter'],str(i))
  ok('Adão: Avançado continua travado até metade do Intermediário',i['av'] is False,str(i))
  ok('Adão: sem aviso de teste grátis',not i['aviso'])
  ok('Adão: sem erros JS',not e,str(e[:2]))
  for pgn in ['library','study']:
   await _.evaluate(f"page='{pgn}';render()");await _.wait_for_timeout(500)
   t=await _.evaluate("document.querySelector('#app').innerText")
   ok(f'Adão: tela {pgn} sem cadeados no Básico/Intermediário',t.count('🔒')<=3,str(t.count('🔒'))+' cadeados')
   await _.screenshot(path=f'/home/claude/qa355_{pgn}.png',full_page=True)
  i,e,_=await conta(b,'luizq524@gmail.com')
  ok('Luiz: Vitalício parcelado até 20/12/2026',i['plan']=='parcelado' and i['exp']=='2026-12-20',str(i))
  ok('Luiz: Básico e Intermediário liberados',i['bas'] and i['inter'],str(i))
  ok('Luiz: sem erros JS',not e,str(e[:2]))
  i,e,_=await conta(b,'outro@x.com')
  ok('Outro e-mail não ganha plano',i['plan'] in ('teste','gratuito'),str(i))
  await b.close()
asyncio.run(main())
for r in R:print(*r)
print('FALHAS:',sum(1 for r in R if r[0]=='✗'))
