import asyncio,os
from playwright.async_api import async_playwright
from protecao import proteger
F='file://'+os.path.abspath('../../app/index.html')
R=[];ok=lambda n,c,i='':R.append(('✓' if c else '✗',n,i))
E='adaojairdossantossantos@gmail.com'
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch();proteger(b)
  c=await b.new_context(viewport={'width':800,'height':1280});pg=await c.new_page();err=[];pg.on('pageerror',lambda x:err.append(str(x)))
  await pg.goto(F);await pg.wait_for_timeout(800)
  await pg.evaluate("authMode='entrar';page='login';render()");await pg.wait_for_timeout(200)
  ok('Campos com nome certo para o gerenciador de senhas',await pg.evaluate("$('#lg-email').name==='username'&&$('#lg-pass').name==='password'"))
  await pg.fill('#lg-email','');await pg.fill('#lg-pass',E);await pg.click('#lg-go');await pg.wait_for_timeout(500)
  i=await pg.evaluate("({e:$('#lg-email').value,p:$('#lg-pass').value,m:$('#lg-msg').textContent})")
  ok('E-mail salvo no campo da senha é corrigido',i['e']==E and i['p']=='' and 'SENHA' in i['m'],str(i)[:120])
  await pg.fill('#lg-pass','adao2026');await pg.click('#lg-go');await pg.wait_for_timeout(5000)
  i=await pg.evaluate("({s:ACC.session,plan:(curUser()||{}).plan,pg:page})")
  ok('Adão (pagante) entra direto no aparelho novo com o Vitalício',i['s']==E and i['plan']=='vitalicio',str(i))
  c2=await b.new_context();p2=await c2.new_page();await p2.goto(F);await p2.wait_for_timeout(800)
  await p2.evaluate("authMode='entrar';page='login';render()");await p2.fill('#lg-email','qualquer@x.com');await p2.fill('#lg-pass','abc123');await p2.click('#lg-go');await p2.wait_for_timeout(3000)
  ok('E-mail não pagante NÃO entra direto (vê o botão de primeira vez)',not await p2.evaluate("ACC.session") and bool(await p2.query_selector('#lg-primeira')))
  await pg.screenshot(path='/home/claude/qa359.png')
  ok('Sem erros JS',not err,str(err[:2]))
  await b.close()
asyncio.run(main())
for r in R:print(*r)
print('FALHAS:',sum(1 for r in R if r[0]=='✗'))
