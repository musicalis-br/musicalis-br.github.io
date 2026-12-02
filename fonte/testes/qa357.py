import asyncio,os
from playwright.async_api import async_playwright
from protecao import proteger
NOVO='file://'+os.path.abspath('../../app/index.html')
VELHO='file:///home/claude/prospectarion/musicalis/app/index.html'
R=[];ok=lambda n,c,i='':R.append(('✓' if c else '✗',n,i))
CRI="ehCriadorEmail=async e=>e==='kenny@x.com';"
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch();proteger(b)
  import json,gzip,base64
  pac={'musicalis_migrar':1,'conta':{'email':'kenny@x.com','nome':'Kenny Sax29','salt':'00'*16,'hash':'11'*32,'planoAntigo':'teste','plan':'teste','exp':'2026-12-05'},
       'backup':{'musicalis_backup':2,'email':'kenny@x.com','estado':{'reps':{('ex%d'%i):4 for i in range(12)},'seals':{'Básico B1':1}}}}
  url='https://musicalis-br.github.io/app/#migrarz='+base64.urlsafe_b64encode(gzip.compress(json.dumps(pac).encode())).decode().rstrip('=')
  c2=await b.new_context(viewport={'width':412,'height':915});p2=await c2.new_page();e2=[];p2.on('pageerror',lambda x:e2.append(str(x)))
  await p2.add_init_script("window.addEventListener('DOMContentLoaded',()=>{try{ehCriadorEmail=async e=>e==='kenny@x.com'}catch(x){}})")
  await p2.goto(NOVO+url[url.index('#'):]);await p2.wait_for_timeout(3500)
  i=await p2.evaluate("({s:ACC.session,u:!!ACC.users['kenny@x.com'],pg:page,m:($('#lg-msg')||{}).textContent||'',pend:!!localStorage.getItem('musicalis_mig_criador')})")
  ok('E-mail do Criador vindo do antigo NÃO vira conta de aluno',not i['s'] and not i['u'],str(i))
  ok('Abre a entrada do Criador pedindo a senha do Criador',i['pg']=='login' and 'Criador' in i['m'],i['m'][:90])
  ok('Progresso fica guardado para depois',i['pend'])
  # entra como Criador (chave simulada)
  await p2.evaluate("""(async()=>{const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);chaveConfere=async()=>true;
   const e='kenny@x.com';const s=hex(crypto.getRandomValues(new Uint8Array(16)));ACC.users[e]={salt:s,hash:await pbkdf2('xyz',s),created:hojeISO()};await ativarCriador(kp.privateKey,e);ACC.users[e].role='owner';enterSession(e)})()""")
  await p2.wait_for_timeout(1500)
  i=await p2.evaluate("""({o:isOwner(),reps:Object.keys(S.reps||{}).length,av:modUnlocked(modules().find(m=>/^Avançado A5/.test(m.name))),
   all:EXS.filter(e=>!e.custom).every(e=>canAccess(e.id)),aviso:/teste grátis/.test((page='home',render(),document.body.innerText))})""")
  ok('Criador: progresso do antigo juntado',i['o'] and i['reps']>=12,str(i))
  ok('Criador: tudo liberado (Básico, Intermediário, Avançado)',i['av'] and i['all'],str(i))
  ok('Criador: sem aviso de teste grátis',not i['aviso'])
  # aparelho com conta de aluno antiga num e-mail do Criador
  c3=await b.new_context();p3=await c3.new_page();await p3.add_init_script("window.addEventListener('DOMContentLoaded',()=>{try{ehCriadorEmail=async e=>e==='kenny@x.com'}catch(x){}})")
  await p3.goto(NOVO);await p3.wait_for_timeout(700)
  await p3.evaluate("""(async()=>{const e='kenny@x.com',s=hex(crypto.getRandomValues(new Uint8Array(16)));ACC.users[e]={salt:s,hash:await pbkdf2('abc123',s),role:'aluno',plan:'teste',exp:'2026-12-05',nome:'Kenny',name:'Kenny',tel:'51984168848',cidade:'x',uf:'RS'};saveAcc();enterSession(e)})()""")
  await p3.wait_for_timeout(2500)
  i=await p3.evaluate("({s:ACC.session,pg:page})")
  ok('Conta de aluno num e-mail do Criador sai e pede a senha do Criador',not i['s'] and i['pg']=='login',str(i))
  c4=await b.new_context();p4=await c4.new_page();await p4.goto(NOVO);await p4.wait_for_timeout(700)
  await p4.evaluate("""(async()=>{const e='aluno@x.com',s=hex(crypto.getRandomValues(new Uint8Array(16)));ACC.users[e]={salt:s,hash:await pbkdf2('abc123',s),role:'aluno',plan:'teste',exp:'2026-12-05',nome:'A',name:'A',tel:'51911112222',cidade:'x',uf:'RS'};saveAcc();enterSession(e)})()""")
  await p4.wait_for_timeout(2500)
  ok('Aluno comum continua normal',await p4.evaluate("ACC.session")=='aluno@x.com')
  ok('Sem erros JS',not e2,str(e2[:2]))
  await b.close()
asyncio.run(main())
for r in R:print(*r)
print('FALHAS:',sum(1 for r in R if r[0]=='✗'))
