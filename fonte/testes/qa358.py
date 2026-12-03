import asyncio,os
from playwright.async_api import async_playwright
from protecao import proteger
F='file://'+os.path.abspath('../../app/index.html')
R=[];ok=lambda n,c,i='':R.append(('✓' if c else '✗',n,i))
async def conta(b,email,plan=None):
 c=await b.new_context(viewport={'width':412,'height':915});pg=await c.new_page();err=[];pg.on('pageerror',lambda x:err.append(str(x)))
 await pg.goto(F);await pg.wait_for_timeout(600)
 await pg.evaluate("""(async(a)=>{const [e,pl]=a;const s=hex(crypto.getRandomValues(new Uint8Array(16)));ACC.users[e]={salt:s,hash:await pbkdf2('abc123',s),role:'aluno',plan:pl||'teste',exp:pl==='anual'?'2027-12-01':'2026-12-05',nome:'Aluno Teste',name:'Aluno Teste',tel:'51999998888',cidade:'Canoas',uf:'RS'};saveAcc();enterSession(e)})(%s)"""%__import__("json").dumps([email,plan]))
 await pg.wait_for_timeout(2500)
 i=await pg.evaluate("""(()=>{const B=CAT_F.filter(i=>i.nivel==='Básico'),I=CAT_F.filter(i=>i.nivel!=='Básico');return {plan:curUser().plan,bas:B.filter(i=>temItem(i.id)).length,nb:B.length,inter:I.filter(i=>temItem(i.id)).length}})()""")
 return i,err,pg
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch();proteger(b)
  i,e,pg=await conta(b,'adaojairdossantossantos@gmail.com')
  ok('Adão (Vitalício): todas as partituras do Básico liberadas',i['plan']=='vitalicio' and i['bas']==i['nb'],str(i))
  await pg.evaluate("FMQ=CAT_F.find(i=>/Brilha/.test(i.t)&&i.nivel==='Básico').id;go('item')");await pg.wait_for_timeout(600)
  t=await pg.evaluate("document.querySelector('#app').innerText")
  ok('Adão: "Brilha, Brilha Estrelinha" abre sem pedir compra','Comprar por' not in t and 'bloqueada' not in t,t[:120])
  await pg.screenshot(path='/home/claude/qa358_brilha.png')
  ok('Adão: sem erros JS',not e,str(e[:2]))
  i,e,_=await conta(b,'luizq524@gmail.com')
  ok('Luiz (Vitalício parcelado): partituras do Básico liberadas',i['bas']==i['nb'],str(i))
  i,e,pg=await conta(b,'anual@x.com')
  await pg.evaluate("contaAplicarLic('anual@x.com','MUS2-A271201-TGTA-LP3ESHVYB6E8T6AZLXGAKZENTFPP9QBB422MEY7MRTR79489W6PSLDHWDLTXXDD889XNF8CY5RJRV4YMGFT87M9X5FZQBW99UENWRJS')");await pg.wait_for_timeout(800)
  i=await pg.evaluate("(()=>{const B=CAT_F.filter(i=>i.nivel==='Básico');return {plan:curUser().plan,bas:B.filter(i=>temItem(i.id)).length,nb:B.length}})()")
  ok('Plano Anual: partituras do Básico liberadas',i['bas']==i['nb'],str(i))
  i,e,_=await conta(b,'teste@x.com')
  ok('Teste grátis: partituras continuam pagas',i['bas']==0,str(i))
  await b.close()
asyncio.run(main())
for r in R:print(*r)
print('FALHAS:',sum(1 for r in R if r[0]=='✗'))
