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
  await pg.fill('#lg-pass','adao2026');await pg.click('#lg-go');await pg.wait_for_timeout(2500)
  ok('Conta não encontrada: aparece o botão de primeira vez',bool(await pg.query_selector('#lg-primeira')),await pg.evaluate("$('#lg-msg').textContent+' | '+document.querySelector('#app').innerText.slice(0,300)"))
  await pg.click('#lg-primeira');await pg.wait_for_timeout(400)
  i=await pg.evaluate("({m:authMode,e:$('#lg-email').value,p:$('#lg-pass').value,p2:($('#lg-pass2')||{}).value})")
  ok('Vai para Criar conta com e-mail e senha já preenchidos',i['m']=='criar' and i['e']==E and i['p']=='adao2026' and i['p2']=='adao2026',str(i))
  for sel,v in [('#lg-nome','Adão Jair dos Santos'),('#lg-tel','51990196869'),('#lg-cid','Porto Alegre')]:
   if await pg.query_selector(sel):await pg.fill(sel,v)
  if await pg.query_selector('#lg-uf'):await pg.select_option('#lg-uf','RS')
  await pg.click('#lg-go');await pg.wait_for_timeout(4000)
  i=await pg.evaluate("({s:ACC.session,plan:(curUser()||{}).plan})")
  ok('Entra e o Vitalício do Adão aparece',i['s']==E and i['plan']=='vitalicio',str(i))
  await pg.screenshot(path='/home/claude/qa359.png')
  ok('Sem erros JS',not err,str(err[:2]))
  await b.close()
asyncio.run(main())
for r in R:print(*r)
print('FALHAS:',sum(1 for r in R if r[0]=='✗'))
