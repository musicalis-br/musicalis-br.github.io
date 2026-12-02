import asyncio,os,json,hashlib
from playwright.async_api import async_playwright
from protecao import proteger
F='file://'+os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','app','index.html'))
R=[];ok=lambda n,c,i='':R.append(('✓' if c else '✗',n,i))
DB={};CODES={};CHAMADAS=[]
def srv(d):
 a=d.get('acao');e=(d.get('email') or '').lower();CHAMADAS.append(a);c=DB.get(e)
 sha=lambda h:hashlib.sha256(h.encode()).hexdigest()
 if a=='conta_sal':return {'ok':True,'status':'existe','sal':c['sal']} if c and c.get('sal') else {'ok':True,'status':'nao'}
 if a=='conta_entrar':
  if not c or not c.get('sal'):return {'ok':True,'status':'nao'}
  if sha(d['hash'])!=c['ver']:return {'ok':True,'status':'senha'}
  return {'ok':True,'status':'ok','sal':c['sal'],'nome':c['nome'],'telefone':c['tel'],'licenca':c.get('lic','')}
 if a=='conta_salvar':
  if not c:DB[e]={'sal':d['sal'],'ver':sha(d['hash']),'nome':d.get('nome',''),'tel':d.get('telefone',''),'lic':d.get('licenca','')};return {'ok':True,'status':'criada'}
  if sha(d['hash'])!=c['ver']:return {'ok':True,'status':'senha'}
  if d.get('licenca'):c['lic']=d['licenca']
  return {'ok':True,'status':'ok'}
 if a=='senha_codigo':
  if not c:return {'ok':True,'status':'nao'}
  CODES[e]='123456';return {'ok':True,'status':'enviado'}
 if a=='senha_nova':
  if d.get('codigo')!=CODES.get(e):return {'ok':True,'status':'invalido'}
  c['sal']=d['sal'];c['ver']=sha(d['hash']);return {'ok':True,'status':'ok','nome':c['nome'],'telefone':c['tel'],'licenca':c.get('lic','')}
 if a=='cofre_obter':return {'ok':True,'cofre':(c or {}).get('cofre','')}
 if a=='cofre_salvar':
  if d.get('token')!='TOK':return {'erro':'token inválido'}
  DB.setdefault(e,{'nome':'Criador','tel':''})['cofre']=d['cofre'];return {'ok':True,'status':'ok'}
 if a=='aparelho':return {'ok':True,'status':'ok'}
 if a=='rec_salvar':
  if not c:return {'ok':True,'status':'nao'}
  if sha(d['hash'])!=c['ver']:return {'ok':True,'status':'senha'}
  c['rec']=sha(d['rec']);return {'ok':True,'status':'ok'}
 if a=='rec_usar':
  if not c:return {'ok':True,'status':'nao'}
  if not c.get('rec'):return {'ok':True,'status':'semrec'}
  if sha(d['rec'])!=c['rec']:return {'ok':True,'status':'invalido'}
  c['sal']=d['sal'];c['ver']=sha(d['hash']);c['rec']='';return {'ok':True,'status':'ok','nome':c['nome'],'telefone':c['tel'],'licenca':c.get('lic','')}
 return {'ok':True}
async def rota(route):
 r=route.request
 if r.method=='POST':
  try:d=json.loads(r.post_data or '{}')
  except Exception:d={}
  await route.fulfill(status=200,content_type='application/json',body=json.dumps(srv(d)))
 else:await route.fulfill(status=200,content_type='application/json',body='{"ok":true,"versoes":[]}')
async def aparelho(b,vw=(412,915)):
 c=await b.new_context(viewport={'width':vw[0],'height':vw[1]});await c.route('https://script.google.com/**',rota)
 pg=await c.new_page();err=[];pg.on('pageerror',lambda x:err.append(str(x)));await pg.goto(F);await pg.wait_for_timeout(500);return c,pg,err
async def entrar(pg,e,p):
 await pg.evaluate("authMode='entrar';page='login';render()");await pg.fill('#lg-email',e);await pg.fill('#lg-pass',p);await pg.click('#lg-go');await pg.wait_for_timeout(1500)
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch();proteger(b)
  c1,p1,e1=await aparelho(b)
  await p1.evaluate("authMode='criar';page='login';render()")
  for sel,v in [('#lg-nome','Adao Teste'),('#lg-tel','51911112222'),('#lg-cid','Canoas'),('#lg-email','adao@x.com'),('#lg-pass','abc123'),('#lg-pass2','abc123')]:
   if await p1.query_selector(sel):await p1.fill(sel,v)
  if await p1.query_selector('#lg-uf'):await p1.select_option('#lg-uf','RS')
  await p1.click('#lg-go');await p1.wait_for_timeout(2000)
  await p1.evaluate("page='home';render()");await p1.wait_for_timeout(1200)
  cod=await p1.evaluate("curUser().recPend||''")
  ok('Aluno vê o cartão da senha de recuperação no Início',bool(await p1.query_selector('#rec-card')) and len(cod)==19,cod)
  await p1.screenshot(path='/home/claude/qa354_cartao.png')
  await p1.click('#rec-card .btn.gold');await p1.wait_for_timeout(1200)
  ok('"Já anotei" guarda na planilha e o cartão some',bool(DB['adao@x.com'].get('rec')) and not await p1.query_selector('#rec-card'))
  await p1.evaluate("page='profile';render()");await p1.wait_for_timeout(300)
  ok('Perfil mostra que está guardada e permite gerar outra',bool(await p1.query_selector('#rec-card a')))
  # outro aparelho: esqueceu a senha
  c2,p2,e2=await aparelho(b,(800,1280))
  await p2.evaluate("NS={etapa:'email',email:''};page='novasenha';render()");await p2.wait_for_timeout(200)
  ok('Senha de recuperação NÃO aparece antes de tentar o e-mail',not await p2.query_selector('#lk-rec2'))
  await p2.fill('#ns-email','adao@x.com');await p2.click('#lg-go');await p2.wait_for_timeout(800)
  ok('Depois de pedir o código, aparece o 3º caminho',bool(await p2.query_selector('#lk-rec2')))
  await p2.click('#lk-rec2');await p2.wait_for_timeout(300)
  await p2.fill('#rc2-cod','AAAA-BBBB-CCCC-DDDD');await p2.fill('#rc2-p1','nova777');await p2.fill('#rc2-p2','nova777');await p2.click('#lg-go');await p2.wait_for_timeout(1200)
  ok('Senha de recuperação errada é recusada',await p2.evaluate("/incorreta/.test($('#lg-msg').textContent)") and not await p2.evaluate("ACC.session"))
  await p2.screenshot(path='/home/claude/qa354_recuperar.png')
  await p2.fill('#rc2-cod',cod.lower());await p2.click('#lg-go');await p2.wait_for_timeout(1500)
  ok('Senha de recuperação certa: nova senha e entra',await p2.evaluate("ACC.session")=='adao@x.com')
  ok('Depois de usar, gera outra para anotar',bool(await p2.query_selector('#rec-card')) and await p2.evaluate("curUser().recPend")!=cod)
  await p2.evaluate("logout()");await p2.wait_for_timeout(200)
  c3,p3,e3=await aparelho(b,(1280,720))
  await entrar(p3,'adao@x.com','nova777')
  ok('Notebook: entra com a senha nova',await p3.evaluate("ACC.session")=='adao@x.com')
  # usar o mesmo código de novo: não vale
  await p3.evaluate("logout()");await p3.evaluate("RC={email:'adao@x.com'};page='recaluno';render()");await p3.wait_for_timeout(200)
  await p3.fill('#rc2-cod',cod);await p3.fill('#rc2-p1','xyz999');await p3.fill('#rc2-p2','xyz999');await p3.click('#lg-go');await p3.wait_for_timeout(1200)
  ok('Senha de recuperação usada perde a validade',not await p3.evaluate("ACC.session"),await p3.evaluate("$('#lg-msg').textContent"))
  # código do Criador não serve aqui
  await p3.evaluate("ehCriadorEmail=async e=>e==='kenny@x.com'");await p3.fill('#rc2-email','kenny@x.com');await p3.click('#lg-go');await p3.wait_for_timeout(500)
  ok('E-mail do Criador vai para a recuperação própria do Criador',await p3.evaluate("page")=='recuperar')
  for n,e in [('1',e1),('2',e2),('3',e3)]:ok(f'Aparelho {n}: sem erros JS',not e,str(e[:2]))
  await b.close()
asyncio.run(main())
for r in R:print(*r)
print('FALHAS:',sum(1 for r in R if r[0]=='✗'))
