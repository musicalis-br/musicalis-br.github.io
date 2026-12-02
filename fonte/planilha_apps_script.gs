/**
 * MUSICALIS • Banco de dados dos alunos + automações • versão 8 (conta em até 3 aparelhos + pagamentos + senha de recuperação do aluno)
 * Já vem preenchido: só colar no Apps Script da planilha "MUSICALIS Alunos", salvar e implantar.
 */
const TOKEN = 'TROQUE';
const PLANILHA_ID = '1c7FSvuF83lop6M753wDQal29k5Jc88Kzf_1vdCPHxyM';
const EMAIL_PROFESSOR = '';          // vazio = e-mail da conta Google dona da planilha
const WHATS_PROFESSOR = '5551984168848';
const ASSINATURA = 'Kenny Anderson • MUSICALIS';
const TZ = 'America/Sao_Paulo';
const KIWIFY_CHAVE = 'TROQUE_KIWIFY';   // vai no fim do endereço do webhook da Kiwify: …/exec?kiwify=ESTA_CHAVE
const APP_URL = 'https://musicalis-br.github.io/app/';

const ABA_ALUNOS = 'Alunos', ABA_EVENTOS = 'Eventos', ABA_VERSOES = 'Versões', ABA_OBS = 'Observações', ABA_RES = 'Resumos';
const COLS = ['email','nome','telefone','instrumento','plano','vencimento','testeInicio','cadastro','ultimoAcesso',
              'ultimoEvento','praticas','evolucao','modulo','versao','acessos',
              'nivelRecomendado','teoria','pratica','exerciciosTotal','exerciciosSemana','minutosSemana','precisaoMedia',
              'buscasPartituras','ultimoExercicio','avaliacaoTeste','observacoes','pagamentoAberto','ouvidoModo','statusContato','cidade','estado',
              'nomeArtistico','saxofones','saxPrincipal','experiencia','redeSocial','idade','emailContato'];
const COL_EVENTOS = ['quando','email','nome','telefone','tipo','plano','detalhe','versao'];

function aba_(nome, cab) {
  const ss = SpreadsheetApp.openById(PLANILHA_ID);
  let sh = ss.getSheetByName(nome);
  if (!sh) { sh = ss.insertSheet(nome); sh.appendRow(cab); sh.setFrozenRows(1); sh.getRange(1,1,1,cab.length).setFontWeight('bold'); return sh; }
  const atual = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0];
  if (atual.length < cab.length || cab.some((c, i) => atual[i] !== c)) { sh.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold'); }
  return sh;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
const soDig_ = t => String(t || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
const txt_ = (v, n) => String(v == null ? '' : v).replace(/^[=+\-@]/, "'$&").slice(0, n || 200);   // impede fórmula injetada
const hoje_ = (d) => Utilities.formatDate(d || new Date(), TZ, 'yyyy-MM-dd');
const fmt_ = x => x instanceof Date ? Utilities.formatDate(x, TZ, 'yyyy-MM-dd') : x;

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.acao === 'info') return json_(info_());
    if (p.acao === 'aparelhos') { if (p.token !== TOKEN) return json_({ erro: 'token inválido' }); return json_(aparelhosLista_()); }
    if (p.acao === 'leads') {
      if (p.token !== TOKEN) return json_({ erro: 'token inválido' });
      const sh = aba_(ABA_ALUNOS, COLS), v = sh.getDataRange().getValues(), cab = v.shift();
      return json_({ ok: true, leads: v.filter(r => r[0]).map(r => { const o = {}; cab.forEach((c, i) => o[c] = fmt_(r[i])); return o; }) });
    }
    return json_({ ok: true, app: 'MUSICALIS', v: 2 });
  } catch (err) { return json_({ erro: String(err) }); }
}

function doPost(e) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const bruto = (e.postData && e.postData.contents) || '{}';
    if (bruto.length > 20000) return json_({ erro: 'envio grande demais' });
    const d = JSON.parse(bruto);
    const q = (e && e.parameter) || {};
    if (q.kiwify) { if (q.kiwify !== KIWIFY_CHAVE) return json_({ erro: 'chave inválida' }); return json_(kiwify_(d)); }
    if ((d.acao === 'lead' || d.acao === 'evento' || /^aparelho/.test(d.acao || '')) && !limite_(d.email)) return json_({ erro: 'limite de envios' });
    if (/^(conta|senha|cofre|rec)_/.test(d.acao || '') && !limite_('c_' + d.email)) return json_({ erro: 'limite de envios' });
    if (d.acao === 'pag_aviso') { if (!limite_('p_' + d.email)) return json_({ erro: 'limite de envios' }); return json_(pagAviso_(d)); }
    if (d.acao === 'pag_status' || d.acao === 'pag_lista') { if (d.token !== TOKEN) return json_({ erro: 'token inválido' }); return json_(d.acao === 'pag_status' ? pagStatus_(d) : pagLista_()); }
    if (d.acao === 'conta_sal') return json_(contaSal_(d));
    if (d.acao === 'conta_entrar') return json_(contaEntrar_(d));
    if (d.acao === 'conta_salvar') return json_(contaSalvar_(d));
    if (d.acao === 'senha_codigo') return json_(senhaCodigo_(d));
    if (d.acao === 'senha_nova') return json_(senhaNova_(d));
    if (d.acao === 'rec_salvar') return json_(recSalvar_(d));
    if (d.acao === 'rec_usar') return json_(recUsar_(d));
    if (d.acao === 'cofre_obter') return json_(cofreObter_(d));
    if (d.acao === 'cofre_salvar') { if (d.token !== TOKEN) return json_({ erro: 'token inválido' }); return json_(cofreSalvar_(d)); }
    if (d.acao === 'aparelho') return json_(aparelho_(d));
    if (d.acao === 'aparelho_codigo') return json_(aparelhoCodigo_(d));
    if (d.acao === 'aparelho_trocar') return json_(aparelhoTrocar_(d));
    if (d.acao === 'aparelho_liberar') { if (d.token !== TOKEN) return json_({ erro: 'token inválido' }); return json_(aparelhoLiberar_(d)); }
    if (d.acao === 'lead') return json_(lead_(d));
    if (d.acao === 'evento') return json_(evento_(d));
    if (d.acao === 'config') { if (d.token !== TOKEN) return json_({ erro: 'token inválido' });
      PropertiesService.getScriptProperties().setProperty('pagamento', JSON.stringify(d.pagamento || {})); return json_({ ok: true }); }
    if (d.acao === 'publicar') { if (d.token !== TOKEN) return json_({ erro: 'token inválido' });
      if (!/^\d+\.\d+$/.test(d.v || '')) return json_({ erro: 'versão inválida' });
      aba_(ABA_VERSOES, ['versao','data','notas','apk']).appendRow([d.v, txt_(d.data, 10), txt_(d.notas, 2000), txt_(d.apk, 500)]);
      return json_({ ok: true }); }
    return json_({ erro: 'ação desconhecida' });
  } catch (err) { return json_({ erro: String(err) }); }
  finally { lock.releaseLock(); }
}

/* ---------- proteção: no máximo 300 envios por hora para cada e-mail ---------- */
function limite_(email) {
  const c = CacheService.getScriptCache(), k = 'lim_' + String(email || '').toLowerCase().slice(0, 120), n = Number(c.get(k) || 0);
  if (n >= 300) return false; c.put(k, String(n + 1), 3600); return true;
}
const TIPOS_OK = ['cadastro','acesso','diagnostico','exercicio','ouvido','partitura','avaliacao_teste','observacao','pagamento','resumo_semana','resumo_mes','teste_encerrado'];

/* ---------- aluno (linha única por e-mail) ---------- */
function linhaAluno_(email) {
  const sh = aba_(ABA_ALUNOS, COLS), v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (String(v[i][0]).toLowerCase() === email) return { sh, linha: i + 1, antigo: v[i], todos: v };
  return { sh, linha: -1, antigo: null, todos: v };
}
function gravar_(sh, linha, obj) {
  const row = COLS.map(c => obj[c] == null ? '' : obj[c]);
  if (linha > 0) sh.getRange(linha, 1, 1, COLS.length).setValues([row]); else sh.appendRow(row);
}
function base_(d, antigo, contarAcesso) {
  const o = {}; COLS.forEach((c, i) => o[c] = antigo ? antigo[i] : '');
  const set = (c, v) => { if (v !== undefined && v !== null && v !== '') o[c] = v; };
  set('email', txt_(d.email, 120).toLowerCase().trim()); set('nome', txt_(d.nome, 120)); set('telefone', txt_(d.telefone, 30));
  set('instrumento', txt_(d.instrumento, 30)); set('plano', txt_(d.plano, 20)); o.vencimento = txt_(d.vencimento, 10) || o.vencimento;
  set('praticas', Number(d.praticas) || ''); set('evolucao', txt_(d.evolucao, 10)); set('modulo', txt_(d.modulo, 40)); set('versao', txt_(d.versao, 10));
  ['nivelRecomendado','teoria','pratica','exerciciosSemana','minutosSemana','precisaoMedia','buscasPartituras','ouvidoModo'].forEach(c => set(c, txt_(d[c], 40)));
  set('cidade', txt_(d.cidade, 60)); set('estado', txt_(d.estado, 2).toUpperCase());
  ['nomeArtistico','saxofones','saxPrincipal','experiencia','redeSocial','emailContato'].forEach(c => set(c, txt_(d[c], 120)));
  if (Number(d.idade) >= 5 && Number(d.idade) <= 100) o.idade = Number(d.idade);
  if (!o.cadastro) o.cadastro = txt_(d.cadastro, 10) || hoje_();
  if (!o.testeInicio) o.testeInicio = txt_(d.testeInicio, 10);
  o.ultimoAcesso = new Date(); if (contarAcesso) o.acessos = (Number(o.acessos) || 0) + 1;
  return o;
}
function lead_(d) {
  const email = txt_(d.email, 120).toLowerCase().trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { erro: 'e-mail inválido' };
  const { sh, linha, antigo, todos } = linhaAluno_(email), tel = soDig_(d.telefone);
  let testeUsado = false;
  if (d.evento === 'cadastro' && d.plano === 'teste') {
    for (let i = 1; i < todos.length; i++) if (String(todos[i][0]).toLowerCase() !== email && todos[i][6] && tel && soDig_(todos[i][2]) === tel) testeUsado = true;
    if (antigo && antigo[6] && antigo[6] !== d.testeInicio) testeUsado = true;
  }
  const o = base_(d, antigo, true);
  if (testeUsado) { o.plano = 'gratuito'; o.vencimento = ''; }
  o.ultimoEvento = txt_(d.evento, 40);
  if (/^link_|^pagar/.test(d.evento || '')) o.pagamentoAberto = new Date();
  gravar_(sh, linha, o);
  aba_(ABA_EVENTOS, COL_EVENTOS).appendRow([new Date(), email, o.nome, o.telefone, txt_(d.evento, 40), o.plano, '', o.versao]);
  const mi = /^inscrito_([a-z]+)$/.exec(d.evento || '');
  if (mi) alertaAssinante_(o, mi[1], 'Entrou no app pelo link de assinante (depois do pagamento)');
  return { ok: true, testeUsado };
}
function evento_(d) {
  const email = txt_(d.email, 120).toLowerCase().trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { erro: 'e-mail inválido' };
  const tipo = txt_(d.tipo, 30); if (TIPOS_OK.indexOf(tipo) < 0) return { erro: 'tipo inválido' };
  const { sh, linha, antigo } = linhaAluno_(email), o = base_(d, antigo, false);
  let det = {}; try { det = JSON.parse(d.detalhe || '{}'); } catch (e) {}
  o.ultimoEvento = tipo;
  if (tipo === 'exercicio') { o.exerciciosTotal = (Number(o.exerciciosTotal) || 0) + 1; o.ultimoExercicio = txt_(det.id + (det.mod ? ' • ' + det.mod : ''), 80); }
  if (tipo === 'diagnostico') { o.nivelRecomendado = txt_(det.rec, 40); o.teoria = det.teoria; o.pratica = det.medido ? det.pratica : 'não medida'; }
  if (tipo === 'avaliacao_teste') o.avaliacaoTeste = txt_({ adorei: 'Está gostando', nao_experimentei: 'Ainda não experimentou', dificuldade: 'Teve dificuldade' }[det.resposta] || det.resposta, 60);
  if (tipo === 'observacao') { o.observacoes = txt_(hoje_() + ': ' + det.texto, 500);
    aba_(ABA_OBS, ['quando','nome','email','telefone','observacao','status']).appendRow([new Date(), o.nome, email, o.telefone, txt_(det.texto, 1000), 'nova']); }
  if (tipo === 'pagamento') o.pagamentoAberto = new Date();
  gravar_(sh, linha, o);
  aba_(ABA_EVENTOS, COL_EVENTOS).appendRow([new Date(), email, o.nome, o.telefone, tipo, o.plano, txt_(d.detalhe, 1500), o.versao]);
  return { ok: true };
}

function info_() {
  const sh = aba_(ABA_VERSOES, ['versao','data','notas','apk']), v = sh.getDataRange().getValues(); v.shift();
  const versoes = v.filter(r => r[0]).slice(-30).map(r => ({ v: String(r[0]), data: String(fmt_(r[1])), notas: String(r[2] || ''), apk: String(r[3] || '') }));
  const ult = versoes.filter(x => x.apk).pop();
  let pagamento = {}; try { pagamento = JSON.parse(PropertiesService.getScriptProperties().getProperty('pagamento') || '{}'); } catch (e) {}
  return { ok: true, versoes, apk: ult ? ult.apk : '', pagamento };
}

/* ================= AUTOMAÇÕES ================= */
function alunos_() {
  const v = aba_(ABA_ALUNOS, COLS).getDataRange().getValues(); v.shift();
  return v.filter(r => r[0]).map(r => { const o = {}; COLS.forEach((c, i) => o[c] = r[i]); return o; });
}
function eventos_(dias) {
  const v = aba_(ABA_EVENTOS, COL_EVENTOS).getDataRange().getValues(); v.shift(); const desde = Date.now() - dias * 864e5;
  return v.filter(r => r[0] instanceof Date && r[0].getTime() >= desde).map(r => ({ quando: r[0], email: String(r[1]).toLowerCase(), tipo: r[4], detalhe: r[6] }));
}
const dias_ = iso => { if (!iso) return null; const s = iso instanceof Date ? hoje_(iso) : String(iso).slice(0, 10); return Math.round((new Date(s + 'T00:00:00') - new Date(hoje_() + 'T00:00:00')) / 864e5); };
const primeiro_ = n => String(n || '').trim().split(/\s+/)[0] || 'tudo bem';
function wa_(a, msg) { const t = soDig_(a.telefone); return t ? 'https://wa.me/55' + t + '?text=' + encodeURIComponent(msg + '\n\n' + ASSINATURA) : ''; }
function item_(a, motivo, msg) { const l = wa_(a, msg);
  return '<li style="margin:8px 0"><b>' + a.nome + '</b> • ' + (a.telefone || 'sem WhatsApp') + ' • ' + a.email + '<br><span style="color:#555">' + motivo + '</span>' +
    (l ? '<br><a href="' + l + '" style="display:inline-block;margin-top:4px;background:#1fa855;color:#fff;padding:6px 12px;border-radius:8px;text-decoration:none">Enviar WhatsApp pronto</a>' : '') + '</li>'; }
function enviarEmail_(assunto, html) { const para = EMAIL_PROFESSOR || Session.getEffectiveUser().getEmail(); MailApp.sendEmail({ to: para, subject: assunto, htmlBody: html }); }

function automacaoDiaria() {
  const A = alunos_().filter(a => a.plano !== 'criador'), ev = eventos_(3), S = [];
  const arm = avisoArmazenamento_(); if (arm) S.push(arm);
  const novos = A.filter(a => dias_(a.cadastro) === -1 || dias_(a.cadastro) === 0);
  const amanha = A.filter(a => a.plano === 'teste' && dias_(a.vencimento) === 1);
  const acabou = A.filter(a => (a.plano === 'teste' || a.plano === 'gratuito') && a.testeInicio && [-1, -2].includes(dias_(a.vencimento)));
  const pagou = new Set(ev.filter(e => /ativ/.test(e.tipo)).map(e => e.email));
  const pagto = A.filter(a => a.pagamentoAberto instanceof Date && Date.now() - a.pagamentoAberto.getTime() < 3 * 864e5 && /teste|gratuito/.test(a.plano) && !pagou.has(a.email));
  const sumidos = A.filter(a => a.ultimoAcesso instanceof Date && /teste|mensal|trimestral|semestral|anual|vitalicio|escola|parcelado/.test(a.plano) && (Date.now() - a.ultimoAcesso.getTime()) / 864e5 >= 5 && (Date.now() - a.ultimoAcesso.getTime()) / 864e5 < 6);
  const obs = aba_(ABA_OBS, ['quando','nome','email','telefone','observacao','status']).getDataRange().getValues().slice(1).filter(r => r[5] === 'nova');
  const sec = (t, L) => L.length ? '<h3 style="margin:18px 0 4px">' + t + ' (' + L.length + ')</h3><ul style="padding-left:18px">' + L.join('') + '</ul>' : '';
  S.push(sec('🆕 Novos cadastros', novos.map(a => item_(a, 'Cadastro ' + fmt_(a.cadastro) + (a.nivelRecomendado ? ' • nível recomendado: ' + a.nivelRecomendado : ' • ainda não fez o diagnóstico'),
    'Olá, ' + primeiro_(a.nome) + '! Aqui é o Kenny, do MUSICALIS 🎷 Seja bem-vindo(a)! ' + (a.nivelRecomendado ? 'Seu ponto de partida recomendado é o ' + a.nivelRecomendado + '. ' : 'Comece pelo diagnóstico: o app recomenda o seu nível. ') + 'Qualquer dúvida, é só me chamar por aqui.'))));
  S.push(sec('⏳ Teste termina amanhã', amanha.map(a => item_(a, 'Práticas: ' + (a.exerciciosTotal || 0) + (a.avaliacaoTeste ? ' • respondeu: ' + a.avaliacaoTeste : ''),
    'Olá, ' + primeiro_(a.nome) + '! Seu teste grátis do MUSICALIS termina amanhã. Está gostando? ' + (Number(a.exerciciosTotal) ? 'Vi que você já fez ' + a.exerciciosTotal + ' prática(s), parabéns! ' : 'Já experimentou algum exercício do seu nível' + (a.nivelRecomendado ? ' (' + a.nivelRecomendado + ')' : '') + '? ') + 'Posso te ajudar a escolher o plano ideal para continuar.'))));
  S.push(sec('💳 Abriu o pagamento e ainda não ativou', pagto.map(a => item_(a, 'Abriu o pagamento em ' + Utilities.formatDate(a.pagamentoAberto, TZ, 'dd/MM HH:mm'),
    'Olá, ' + primeiro_(a.nome) + '! Vi que você abriu o pagamento do MUSICALIS. Deu tudo certo com o link? Se precisar, te ajudo por aqui e já te envio o acesso.'))));
  S.push(sec('🔚 Teste terminou e não assinou', acabou.map(a => item_(a, 'Terminou em ' + fmt_(a.vencimento) + ' • práticas: ' + (a.exerciciosTotal || 0),
    'Olá, ' + primeiro_(a.nome) + '! Seu teste do MUSICALIS terminou. Quer continuar de onde parou? Seu progresso está guardado. Te mando as opções de plano?'))));
  S.push(sec('😴 Sem estudar há 5 dias', sumidos.map(a => item_(a, 'Último acesso ' + fmt_(a.ultimoAcesso) + ' • módulo ' + (a.modulo || '—'),
    'Olá, ' + primeiro_(a.nome) + '! Sentimos sua falta no MUSICALIS 🎷 15 minutinhos hoje já fazem diferença. Seu próximo passo: ' + (a.modulo || 'o próximo exercício') + '.'))));
  S.push(secaoPagamentos_(sec));
  const debito = A.filter(a => /mensal|trimestral|semestral|anual|escola|parcelado/.test(a.plano) && a.vencimento && dias_(a.vencimento) !== null && dias_(a.vencimento) <= 2 && dias_(a.vencimento) >= -30);
  S.push(sec('💸 Vencendo ou em débito', debito.map(a => { const d = dias_(a.vencimento), parc = a.plano === 'parcelado';
    return item_(a, (parc ? 'Vitalício parcelado' : 'Plano ' + a.plano) + ' • ' + (d < 0 ? 'EM ATRASO há ' + (-d) + ' dia(s) (venceu ' + fmt_(a.vencimento) + ') • funções pagas bloqueadas no app' : d === 0 ? 'vence HOJE' : 'vence em ' + d + ' dia(s) (' + fmt_(a.vencimento) + ')'),
      d < 0 ? 'Olá, ' + primeiro_(a.nome) + '! ' + (parc ? 'A parcela do seu MUSICALIS Vitalício' : 'O seu plano do MUSICALIS') + ' venceu em ' + fmt_(a.vencimento) + ' e algumas funções do app ficaram pausadas. Assim que o pagamento for feito, eu libero na hora. Precisa de ajuda com o pagamento?'
            : 'Olá, ' + primeiro_(a.nome) + '! Passando para lembrar que ' + (parc ? 'a parcela do seu MUSICALIS Vitalício' : 'o seu plano do MUSICALIS') + ' vence ' + (d === 0 ? 'hoje' : 'em ' + fmt_(a.vencimento)) + '. Pagando até a data, tudo continua funcionando sem interrupção. 🎷'); })));
  const tent = eventos_(1).filter(e => e.tipo === 'aparelho' && /outro_aparelho/.test(e.detalhe || ''));
  if (tent.length) { const por = {}; tent.forEach(e => { por[e.email] = por[e.email] || { n: 0, nome: e.nome }; por[e.email].n++; });
    S.push('<h3 style="margin:18px 0 4px">📱 Tentativas de acesso em outro aparelho (24 h)</h3><p style="color:#555;margin:0">Pode ser troca de celular ou senha compartilhada. Veja a aba <b>Aparelhos</b>.</p><ul style="padding-left:18px">' + Object.keys(por).map(k => '<li><b>' + (por[k].nome || k) + '</b> (' + k + '): ' + por[k].n + ' tentativa(s)</li>').join('') + '</ul>'); }
  if (obs.length) S.push('<h3 style="margin:18px 0 4px">💬 Observações novas dos alunos (' + obs.length + ')</h3><ul style="padding-left:18px">' + obs.map(r => '<li><b>' + r[1] + '</b> (' + r[2] + '): ' + r[4] + '</li>').join('') + '</ul><p style="color:#555">Marque como "lida" na aba Observações.</p>');
  const semPlano = relatorioSemPlano_(A);
  const usando = semPlano.filter(a => a.ultimoAcesso instanceof Date && (Date.now() - a.ultimoAcesso.getTime()) / 864e5 <= 7);
  if (usando.length) S.push('<h3 style="margin:18px 0 4px">👀 Usando o app sem plano pago (' + usando.length + ')</h3><p style="color:#555;margin:0">Lista completa na aba <b>Sem plano</b> da planilha.</p><ul style="padding-left:18px">' + usando.map(a => '<li><b>' + a.nome + '</b> • ' + (a.cidade || '—') + '/' + (a.estado || '—') + ' • ' + (a.telefone || 'sem WhatsApp') + ' • ' + a.email + '<br><span style="color:#555">' + a.situacao + '</span></li>').join('') + '</ul>');
  const corpo = S.join('');
  if (!corpo) return;
  enviarEmail_('MUSICALIS • quem chamar hoje (' + Utilities.formatDate(new Date(), TZ, 'dd/MM') + ')',
    '<div style="font-family:Arial,sans-serif;font-size:15px;max-width:640px"><h2 style="margin:0">🎷 MUSICALIS • seu dia</h2><p>Toque em "Enviar WhatsApp pronto": a mensagem abre pronta, é só conferir e enviar.</p>' + corpo + '</div>');
}

/* aba 'Sem plano': quem usa o app sem ter pago (teste ativo, teste encerrado ou gratuito) */
function relatorioSemPlano_(A) {
  const L = (A || alunos_()).filter(a => a.plano !== 'criador' && !/mensal|trimestral|semestral|anual|vitalicio|escola|parcelado/.test(a.plano)).map(a => {
    const d = dias_(a.vencimento); a.situacao = a.plano === 'teste' && d !== null && d >= 0 ? 'Teste grátis ativo até ' + fmt_(a.vencimento) : a.testeInicio ? 'Teste encerrado em ' + fmt_(a.vencimento || a.testeInicio) + ' • acesso parcial' : 'Gratuito (acesso parcial)'; return a; });
  const cab = ['nome','email','cidade','estado','telefone','situacao','cadastro','ultimoAcesso','acessos','exerciciosTotal'];
  const sh = aba_('Sem plano', cab); if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, cab.length).clearContent();
  if (L.length) sh.getRange(2, 1, L.length, cab.length).setValues(L.map(a => cab.map(c => a[c] instanceof Date ? a[c] : (a[c] == null ? '' : a[c]))));
  return L;
}
function relatorioSemPlano() { relatorioSemPlano_(); }

function estat_(email, ev) {
  const E = ev.filter(e => e.email === email), ex = E.filter(e => e.tipo === 'exercicio'), ou = E.filter(e => e.tipo === 'ouvido');
  let soma = 0, n = 0, acid = 0, oit = 0; ou.forEach(e => { try { const d = JSON.parse(e.detalhe || '{}'); if (d.precisao != null) { soma += d.precisao; n++; } acid += (d.erros && d.erros.acidente) || 0; oit += (d.erros && d.erros.oitava) || 0; } catch (x) {} });
  const dias = new Set(E.map(e => hoje_(e.quando))).size;
  return { dias, exercicios: ex.length, partituras: E.filter(e => e.tipo === 'partitura').length, precisao: n ? Math.round(soma / n) : '', acid, oit };
}
function recomendacao_(s) {
  const r = [];
  if (!s.exercicios) r.push('Não praticou: mandar incentivo e o exercício do nível dele.');
  else if (s.dias < 3) r.push('Pouca constância: sugerir 15–20 min por dia.');
  else r.push('Boa constância: elogiar.');
  if (s.precisao !== '' && s.precisao < 70) r.push('Precisão baixa: diminuir 10 BPM e repetir devagar.');
  if (s.precisao !== '' && s.precisao >= 90) r.push('Precisão alta: subir 5 BPM / avançar.');
  if (s.acid >= 3) r.push('Erra acidentes: revisar armadura antes de tocar.');
  if (s.oit >= 3) r.push('Erra oitavas: revisar tecla de oitava e apoio do ar.');
  r.push('Lembrar pausas: 5 min a cada 25 min (olhos, músculos, embocadura).');
  return r.join(' ');
}
function resumo_(dias, titulo) {
  const A = alunos_().filter(a => a.plano !== 'criador'), ev = eventos_(dias), sh = aba_(ABA_RES, ['data','periodo','nome','email','telefone','plano','dias','exercicios','partituras','precisao','errosAcidente','errosOitava','recomendacao']);
  const L = [];
  A.forEach(a => { const s = estat_(String(a.email).toLowerCase(), ev); if (!s.dias && !/teste|mensal|trimestral|semestral|anual|vitalicio|escola/.test(a.plano)) return;
    const rec = recomendacao_(s); sh.appendRow([new Date(), titulo, a.nome, a.email, a.telefone, a.plano, s.dias, s.exercicios, s.partituras, s.precisao, s.acid, s.oit, rec]);
    L.push('<tr><td><b>' + a.nome + '</b><br>' + a.plano + '</td><td>' + s.dias + '</td><td>' + s.exercicios + '</td><td>' + (s.precisao === '' ? '—' : s.precisao + '%') + '</td><td style="font-size:13px">' + rec + '</td></tr>'); });
  if (!L.length) return;
  enviarEmail_('MUSICALIS • resumo ' + titulo.toLowerCase(), '<div style="font-family:Arial,sans-serif;max-width:760px"><h2>🎷 MUSICALIS • ' + titulo + '</h2><table border="1" cellpadding="6" style="border-collapse:collapse;font-size:14px"><tr style="background:#eee"><th>Aluno</th><th>Dias</th><th>Práticas</th><th>Precisão</th><th>Recomendação</th></tr>' + L.join('') + '</table><p>Detalhes na aba Resumos da planilha.</p></div>');
}
function resumoSemanal() { resumo_(7, 'Semanal'); }
function resumoMensal() { resumo_(30, 'Mensal'); }
function instalarAutomacoes() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('automacaoDiaria').timeBased().everyDays(1).atHour(8).inTimezone(TZ).create();
  ScriptApp.newTrigger('resumoSemanal').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(7).inTimezone(TZ).create();
  ScriptApp.newTrigger('resumoMensal').timeBased().onMonthDay(1).atHour(7).inTimezone(TZ).create();
  [ABA_ALUNOS, ABA_EVENTOS, ABA_OBS, ABA_RES].forEach(n => aba_(n, n === ABA_ALUNOS ? COLS : n === ABA_EVENTOS ? COL_EVENTOS : n === ABA_OBS ? ['quando','nome','email','telefone','observacao','status'] : ['data','periodo','nome','email','telefone','plano','dias','exercicios','partituras','precisao','errosAcidente','errosOitava','recomendacao']));
}


/* ---------- alerta de novo assinante (e-mail na hora) ---------- */
const NOME_PLANO_ = { mensal: 'Mensal', trimestral: 'Trimestral', semestral: 'Semestral', anual: 'Anual', vitalicio: 'Vitalício', parcelado: 'Vitalício parcelado' };
function alertaAssinante_(o, plano, origem, extra) {
  const c = CacheService.getScriptCache(), k = 'alerta_' + o.email + '_' + plano; if (c.get(k)) return; c.put(k, '1', 21600);
  const nome = String(o.nome || o.email), pl = NOME_PLANO_[plano] || plano, wa = wa_(o, 'Olá, ' + primeiro_(o.nome) + '! Seja muito bem-vindo(a) ao MUSICALIS 🎷 Seu plano ' + pl + ' foi recebido. Já estou liberando o seu acesso completo.');
  enviarEmail_('💰 MUSICALIS • novo assinante: ' + nome + ' • plano ' + pl,
    '<div style="font-family:Arial,sans-serif;font-size:15px;max-width:640px"><h2 style="margin:0 0 6px">💰 Novo assinante do MUSICALIS</h2>' +
    '<p style="margin:4px 0"><b>' + nome + '</b> • plano <b>' + pl + '</b>' + (extra ? ' • ' + extra : '') + '</p>' +
    '<p style="margin:4px 0">E-mail: ' + o.email + '<br>WhatsApp: ' + (o.telefone || '—') + '<br>Cidade: ' + (o.cidade || '—') + '/' + (o.estado || '—') + '</p>' +
    '<p style="color:#555;margin:6px 0">' + origem + '</p>' +
    '<p><b>Para liberar o acesso:</b> abra o app → <b>Criador</b> → item 1 (gerar código) → e-mail <b>' + o.email + '</b> → plano <b>' + pl + '</b> → envie o link ao aluno.</p>' +
    (wa ? '<p><a href="' + wa + '" style="display:inline-block;background:#1f9d55;color:#fff;padding:10px 14px;border-radius:10px;text-decoration:none">Enviar WhatsApp de boas-vindas</a></p>' : '') +
    '<p style="color:#555">Antes de liberar, confira o pagamento na Kiwify ou no Pix.</p></div>');
}

/* ---------- webhook da Kiwify: compra aprovada ---------- */
function kiwify_(d) {
  const st = String(d.order_status || d.webhook_event_type || '').toLowerCase();
  const cli = d.Customer || d.customer || {}, prod = d.Product || d.product || {};
  const email = txt_(cli.email, 120).toLowerCase().trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: true, ignorado: 'sem e-mail' };
  const nomeProd = String(prod.product_name || prod.name || d.product_name || '');
  const plano = /vital/i.test(nomeProd) ? 'vitalicio' : /anual/i.test(nomeProd) ? 'anual' : /semest/i.test(nomeProd) ? 'semestral' : /trimest/i.test(nomeProd) ? 'trimestral' : /mensal/i.test(nomeProd) ? 'mensal' : 'outro';
  const { sh, linha, antigo } = linhaAluno_(email), o = base_({ email, nome: cli.full_name || cli.name, telefone: cli.mobile || cli.phone, cidade: cli.city, estado: cli.state }, antigo, false);
  const valor = d.Commissions && d.Commissions.charge_amount ? 'R$ ' + (Number(d.Commissions.charge_amount) / 100).toFixed(2).replace('.', ',') : '';
  if (/paid|approved|aprovad|order_approved/.test(st)) {
    o.ultimoEvento = 'kiwify_pago_' + plano; o.statusContato = txt_('Pago na Kiwify: ' + (NOME_PLANO_[plano] || nomeProd) + ' (' + hoje_() + ') • liberar acesso', 120);
    gravar_(sh, linha, o);
    aba_(ABA_EVENTOS, COL_EVENTOS).appendRow([new Date(), email, o.nome, o.telefone, 'pagamento', o.plano, txt_(JSON.stringify({ kiwify: st, produto: nomeProd, plano, valor, pedido: d.order_id || '' }), 1500), o.versao]);
    alertaAssinante_(o, plano, 'Pagamento APROVADO na Kiwify • produto: ' + nomeProd, valor);
  } else {
    aba_(ABA_EVENTOS, COL_EVENTOS).appendRow([new Date(), email, o.nome || cli.full_name || '', o.telefone || '', 'pagamento', o.plano || '', txt_(JSON.stringify({ kiwify: st, produto: nomeProd }), 1500), '']);
  }
  return { ok: true };
}

/* ---------- aviso de armazenamento do Google (Fotos + Drive + Gmail) ---------- */
function armazenamento_() { const usado = DriveApp.getStorageUsed(), limite = DriveApp.getStorageLimit(); return { usado, limite, pct: limite ? Math.round(usado / limite * 100) : 0 }; }
function avisoArmazenamento_() {
  try { const a = armazenamento_(); if (a.pct < 85) return '';
    const gb = n => (n / 1073741824).toFixed(1).replace('.', ',') + ' GB';
    return '<div style="border:2px solid ' + (a.pct >= 95 ? '#d62828' : '#d39b1f') + ';border-radius:10px;padding:10px 12px;margin:12px 0"><b>' + (a.pct >= 95 ? '🚨' : '⚠️') + ' Armazenamento do Google em ' + a.pct + '%</b> (' + gb(a.usado) + ' de ' + gb(a.limite) + ').<br>' +
      'Quando chega a 100%, a planilha do MUSICALIS para de gravar os dados dos alunos. Libere espaço no Google Fotos (mídias do WhatsApp e vídeos) em <a href="https://one.google.com/storage">one.google.com/storage</a>.</div>';
  } catch (e) { return ''; }
}
/* aviso extra: se passar de 95%, avisa no mesmo dia mesmo sem outras novidades (no máximo 1 vez por dia) */
function verificarArmazenamento() {
  const a = armazenamento_(); if (a.pct < 95) return a;
  const c = CacheService.getScriptCache(); if (c.get('arm_aviso')) return a; c.put('arm_aviso', '1', 21600);
  enviarEmail_('🚨 MUSICALIS • armazenamento do Google quase cheio (' + a.pct + '%)', '<div style="font-family:Arial,sans-serif;font-size:15px">' + avisoArmazenamento_() + '</div>');
  return a;
}
/* rode UMA vez no editor (autoriza a leitura do espaço e agenda a conferência a cada 6 horas) */
function instalarAvisoArmazenamento() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'verificarArmazenamento').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('verificarArmazenamento').timeBased().everyHours(6).create();
  const a = verificarArmazenamento(); Logger.log('Armazenamento do Google: ' + a.pct + '% usado'); return a;
}

/* ================= APARELHOS: 1 aparelho pessoal por assinante ================= */
const ABA_APAR = 'Aparelhos', COL_APAR = ['email','aparelho','descricao','status','registrado','ultimoAcesso','acessos','trocas','ultimaTroca'];
const devOk_ = v => /^[a-f0-9]{32}$/.test(String(v || ''));
function linhasApar_(email) { const sh = aba_(ABA_APAR, COL_APAR), v = sh.getDataRange().getValues(); const L = [];
  for (let i = 1; i < v.length; i++) if (String(v[i][0]).toLowerCase() === email) L.push({ linha: i + 1, email, aparelho: v[i][1], descricao: v[i][2], status: v[i][3], registrado: v[i][4], ultimoAcesso: v[i][5], acessos: Number(v[i][6]) || 0, trocas: Number(v[i][7]) || 0, ultimaTroca: v[i][8] });
  return { sh, L }; }
function evApar_(email, nome, detalhe) { aba_(ABA_EVENTOS, COL_EVENTOS).appendRow([new Date(), email, nome || '', '', 'aparelho', '', txt_(JSON.stringify(detalhe), 1500), '']); }
function nomeAluno_(email) { const r = linhaAluno_(email); return r.antigo ? r.antigo[1] : ''; }
const MAX_APAR = 3;   // celular, tablet e PC/notebook do titular
const ativos_ = L => L.filter(x => x.status === 'ativo');
function aparelho_(d) {
  const email = txt_(d.email, 120).toLowerCase().trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !devOk_(d.aparelho)) return { erro: 'dados inválidos' };
  const { sh, L } = linhasApar_(email), A = ativos_(L), descr = txt_(d.descricao, 80), meu = A.find(x => x.aparelho === d.aparelho);
  if (meu) { sh.getRange(meu.linha, 6, 1, 2).setValues([[new Date(), meu.acessos + 1]]); return { ok: true, status: 'ok', total: A.length, max: MAX_APAR }; }
  if (A.length < MAX_APAR) { const ex = L.find(x => x.aparelho === d.aparelho);
    if (ex) sh.getRange(ex.linha, 3, 1, 5).setValues([[descr || ex.descricao, 'ativo', ex.registrado || new Date(), new Date(), ex.acessos + 1]]);
    else sh.appendRow([email, d.aparelho, descr, 'ativo', new Date(), new Date(), 1, 0, '']);
    evApar_(email, nomeAluno_(email), { acao: 'registrado', aparelho: descr, total: A.length + 1 }); return { ok: true, status: 'ok', novo: true, total: A.length + 1, max: MAX_APAR }; }
  evApar_(email, nomeAluno_(email), { acao: 'tentativa_outro_aparelho', aparelho: descr, registrados: A.map(x => x.descricao).join(', ') });
  const velho = A.slice().sort((a, b) => new Date(a.ultimoAcesso) - new Date(b.ultimoAcesso))[0];
  return { ok: true, status: 'outro', registrado: A.map(x => x.descricao).join(', '), sai: velho.descricao, desde: fmt_(velho.registrado), max: MAX_APAR };
}
function aparelhoCodigo_(d) {
  const email = txt_(d.email, 120).toLowerCase().trim(); if (!devOk_(d.aparelho)) return { erro: 'dados inválidos' };
  const { L } = linhasApar_(email), A = ativos_(L); if (A.length < MAX_APAR) return { ok: true, status: 'livre' };
  const ativo = A.slice().sort((a, b) => new Date(b.ultimaTroca || 0) - new Date(a.ultimaTroca || 0))[0];
  if (ativo.ultimaTroca instanceof Date && Date.now() - ativo.ultimaTroca.getTime() < 30 * 864e5) return { ok: true, status: 'limite' };
  const c = CacheService.getScriptCache(), kN = 'apcN_' + email, n = Number(c.get(kN) || 0); if (n >= 3) return { ok: true, status: 'muitos' };
  c.put(kN, String(n + 1), 86400);
  const codigo = String(Math.floor(100000 + Math.random() * 900000));
  c.put('apc_' + email, JSON.stringify({ codigo, aparelho: d.aparelho, descricao: txt_(d.descricao, 80), tent: 0 }), 900);
  MailApp.sendEmail({ to: email, subject: 'MUSICALIS • código para usar o app neste aparelho: ' + codigo,
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px"><p>Olá! Recebemos um pedido para passar o seu acesso do MUSICALIS para um novo aparelho (<b>' + txt_(d.descricao, 80) + '</b>).</p><p style="font-size:28px;letter-spacing:4px"><b>' + codigo + '</b></p><p>Digite este código no app. Ele vale por 15 minutos. O aparelho usado há mais tempo deixa de ter acesso (o plano vale em até 3 aparelhos seus).</p><p>Se não foi você, ignore este e-mail e avise o professor: o seu acesso continua seguro.</p><p>' + ASSINATURA + '</p></div>' });
  return { ok: true, status: 'enviado' };
}
function aparelhoTrocar_(d) {
  const email = txt_(d.email, 120).toLowerCase().trim(), c = CacheService.getScriptCache(), raw = c.get('apc_' + email); if (!raw) return { ok: true, status: 'expirado' };
  const P = JSON.parse(raw); if (P.aparelho !== d.aparelho) return { ok: true, status: 'invalido' };
  if (String(d.codigo || '').trim() !== P.codigo) { P.tent++; if (P.tent >= 5) c.remove('apc_' + email); else c.put('apc_' + email, JSON.stringify(P), 900); return { ok: true, status: 'invalido' }; }
  c.remove('apc_' + email);
  const { sh, L } = linhasApar_(email), A = ativos_(L); let trocas = A.reduce((m, x) => Math.max(m, x.trocas), 0);
  if (A.length >= MAX_APAR) { const velho = A.slice().sort((a, b) => new Date(a.ultimoAcesso) - new Date(b.ultimoAcesso))[0]; sh.getRange(velho.linha, 4).setValue('inativo'); }
  const ex = L.find(x => x.aparelho === P.aparelho);
  if (ex) sh.getRange(ex.linha, 3, 1, 7).setValues([[P.descricao, 'ativo', ex.registrado || new Date(), new Date(), ex.acessos + 1, trocas + 1, new Date()]]);
  else sh.appendRow([email, P.aparelho, P.descricao, 'ativo', new Date(), new Date(), 1, trocas + 1, new Date()]);
  const nome = nomeAluno_(email); evApar_(email, nome, { acao: 'troca_confirmada', aparelho: P.descricao });
  enviarEmail_('📱 MUSICALIS • ' + (nome || email) + ' trocou de aparelho', '<p><b>' + (nome || email) + '</b> (' + email + ') confirmou pelo e-mail a troca para: <b>' + P.descricao + '</b>. Troca nº ' + (trocas + 1) + '.</p>');
  return { ok: true, status: 'ok' };
}
function aparelhoLiberar_(d) { const email = txt_(d.email, 120).toLowerCase().trim(), { sh, L } = linhasApar_(email);
  L.forEach(x => { if (x.status === 'ativo') sh.getRange(x.linha, 4).setValue('inativo'); }); evApar_(email, nomeAluno_(email), { acao: 'liberado_pelo_professor' }); return { ok: true, status: 'liberado' }; }
function aparelhosLista_() { const v = aba_(ABA_APAR, COL_APAR).getDataRange().getValues(); v.shift(); const tent = {};
  eventos_(7).filter(e => e.tipo === 'aparelho' && /outro_aparelho/.test(e.detalhe || '')).forEach(e => tent[e.email] = (tent[e.email] || 0) + 1);
  return { ok: true, aparelhos: v.filter(r => r[0]).map(r => ({ email: r[0], descricao: r[2], status: r[3], registrado: fmt_(r[4]), ultimoAcesso: fmt_(r[5]), acessos: r[6], trocas: r[7], tentativas7d: tent[r[0]] || 0 })) }; }


/* ================= CONTA: o mesmo e-mail e senha em todos os aparelhos do titular (v6) =================
   A senha nunca chega aqui: o app manda só o resultado do PBKDF2 (120 mil rodadas) e a planilha guarda o SHA-256 dele.
   A senha só muda quando o aluno pede "Esqueci minha senha" (código no e-mail). */
const ABA_CONTAS = 'Contas', COL_CONTAS = ['email','sal','verificador','nome','telefone','cidade','estado','licenca','cofre','criada','atualizada','trocasSenha','recuperacao'];
const hexOk_ = (v, n) => new RegExp('^[a-f0-9]{' + n + '}$').test(String(v || ''));
const sha_ = t => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t)).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
const emailOk_ = e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
function linhaConta_(email) { const sh = aba_(ABA_CONTAS, COL_CONTAS), v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (String(v[i][0]).toLowerCase() === email) { const o = {}; COL_CONTAS.forEach((c, j) => o[c] = v[i][j]); return { sh, linha: i + 1, c: o }; }
  return { sh, linha: -1, c: null }; }
function erros_(email, somar) { const c = CacheService.getScriptCache(), k = 'cerr_' + email, n = Number(c.get(k) || 0); if (somar) c.put(k, String(n + 1), 3600); return n; }
function contaSal_(d) { const email = txt_(d.email, 120).toLowerCase().trim(); if (!emailOk_(email)) return { erro: 'dados inválidos' };
  const r = linhaConta_(email); return r.c ? { ok: true, status: 'existe', sal: String(r.c.sal) } : { ok: true, status: 'nao' }; }
function contaEntrar_(d) { const email = txt_(d.email, 120).toLowerCase().trim(); if (!emailOk_(email) || !hexOk_(d.hash, 64)) return { erro: 'dados inválidos' };
  if (erros_(email) >= 10) return { ok: true, status: 'bloqueado' };
  const r = linhaConta_(email); if (!r.c) return { ok: true, status: 'nao' };
  if (sha_(d.hash) !== String(r.c.verificador)) { erros_(email, true); return { ok: true, status: 'senha' }; }
  return { ok: true, status: 'ok', sal: String(r.c.sal), nome: String(r.c.nome || ''), telefone: String(r.c.telefone || ''), cidade: String(r.c.cidade || ''), estado: String(r.c.estado || ''), licenca: String(r.c.licenca || '') }; }
function contaSalvar_(d) { const email = txt_(d.email, 120).toLowerCase().trim(); if (!emailOk_(email) || !hexOk_(d.hash, 64) || !hexOk_(d.sal, 32)) return { erro: 'dados inválidos' };
  const r = linhaConta_(email), lic = /^MUS-[A-Z0-9-]{10,80}$/.test(String(d.licenca || '')) ? String(d.licenca) : '';
  if (!r.c) { r.sh.appendRow([email, d.sal, sha_(d.hash), txt_(d.nome, 80), txt_(d.telefone, 20), txt_(d.cidade, 60), txt_(d.estado, 2), lic, '', new Date(), new Date(), 0]); return { ok: true, status: 'criada' }; }
  if (sha_(d.hash) !== String(r.c.verificador)) return { ok: true, status: 'senha' };
  const row = COL_CONTAS.map(c => r.c[c]); if (lic) row[7] = lic; if (d.nome) row[3] = txt_(d.nome, 80); if (d.telefone) row[4] = txt_(d.telefone, 20); row[10] = new Date();
  r.sh.getRange(r.linha, 1, 1, row.length).setValues([row]); return { ok: true, status: 'ok' }; }
function senhaCodigo_(d) { const email = txt_(d.email, 120).toLowerCase().trim(); if (!emailOk_(email)) return { erro: 'dados inválidos' };
  const r = linhaConta_(email); if (!r.c) return { ok: true, status: 'nao' };
  const c = CacheService.getScriptCache(), kN = 'scN_' + email, n = Number(c.get(kN) || 0); if (n >= 3) return { ok: true, status: 'muitos' }; c.put(kN, String(n + 1), 86400);
  const codigo = String(Math.floor(100000 + Math.random() * 900000)); c.put('sc_' + email, JSON.stringify({ codigo, tent: 0 }), 900);
  MailApp.sendEmail({ to: email, subject: 'MUSICALIS • código para criar uma nova senha: ' + codigo,
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px"><p>Olá! Recebemos um pedido para criar uma nova senha no MUSICALIS.</p><p style="font-size:28px;letter-spacing:4px"><b>' + codigo + '</b></p><p>Digite este código no app. Ele vale por 15 minutos. Depois, entre com a nova senha também nos seus outros aparelhos.</p><p>Se não foi você, ignore este e-mail: a sua senha continua a mesma.</p><p>' + ASSINATURA + '</p></div>' });
  return { ok: true, status: 'enviado' }; }
function senhaNova_(d) { const email = txt_(d.email, 120).toLowerCase().trim(), c = CacheService.getScriptCache(), raw = c.get('sc_' + email);
  if (!raw) return { ok: true, status: 'expirado' }; if (!hexOk_(d.hash, 64) || !hexOk_(d.sal, 32)) return { erro: 'dados inválidos' };
  const P = JSON.parse(raw); if (String(d.codigo || '').trim() !== P.codigo) { P.tent++; if (P.tent >= 5) c.remove('sc_' + email); else c.put('sc_' + email, JSON.stringify(P), 900); return { ok: true, status: 'invalido' }; }
  c.remove('sc_' + email); c.remove('cerr_' + email);
  const r = linhaConta_(email); if (!r.c) return { ok: true, status: 'nao' };
  r.sh.getRange(r.linha, 2, 1, 2).setValues([[d.sal, sha_(d.hash)]]); r.sh.getRange(r.linha, 11, 1, 2).setValues([[new Date(), (Number(r.c.trocasSenha) || 0) + 1]]);
  evApar_(email, String(r.c.nome || ''), { acao: 'nova_senha' });
  return { ok: true, status: 'ok', nome: String(r.c.nome || ''), telefone: String(r.c.telefone || ''), licenca: String(r.c.licenca || '') }; }
/* senha de recuperação do aluno (v8): 3º caminho, só quando o código do e-mail não resolve.
   O app manda só a impressão (SHA-256) da senha de recuperação; aqui fica o SHA-256 dela. Vale uma vez. */
function recSalvar_(d) { const email = txt_(d.email, 120).toLowerCase().trim(); if (!emailOk_(email) || !hexOk_(d.hash, 64) || !hexOk_(d.rec, 64)) return { erro: 'dados inválidos' };
  const r = linhaConta_(email); if (!r.c) return { ok: true, status: 'nao' };
  if (sha_(d.hash) !== String(r.c.verificador)) return { ok: true, status: 'senha' };
  r.sh.getRange(r.linha, 13).setValue(sha_(d.rec)); r.sh.getRange(r.linha, 11).setValue(new Date()); return { ok: true, status: 'ok' }; }
function recUsar_(d) { const email = txt_(d.email, 120).toLowerCase().trim(); if (!emailOk_(email) || !hexOk_(d.rec, 64) || !hexOk_(d.hash, 64) || !hexOk_(d.sal, 32)) return { erro: 'dados inválidos' };
  const c = CacheService.getScriptCache(), k = 'rerr_' + email, n = Number(c.get(k) || 0); if (n >= 5) return { ok: true, status: 'bloqueado' };
  const r = linhaConta_(email); if (!r.c) return { ok: true, status: 'nao' }; if (!r.c.recuperacao) return { ok: true, status: 'semrec' };
  if (sha_(d.rec) !== String(r.c.recuperacao)) { c.put(k, String(n + 1), 86400); return { ok: true, status: 'invalido' }; }
  c.remove(k); c.remove('cerr_' + email);
  r.sh.getRange(r.linha, 2, 1, 2).setValues([[d.sal, sha_(d.hash)]]); r.sh.getRange(r.linha, 11, 1, 3).setValues([[new Date(), (Number(r.c.trocasSenha) || 0) + 1, '']]);
  evApar_(email, String(r.c.nome || ''), { acao: 'senha_recuperacao' });
  return { ok: true, status: 'ok', nome: String(r.c.nome || ''), telefone: String(r.c.telefone || ''), licenca: String(r.c.licenca || '') }; }
/* cofre do Criador: chave cifrada com a senha dele (PBKDF2 600 mil + AES-256). Só o app do Criador grava (com o TOKEN). */
function cofreObter_(d) { const email = txt_(d.email, 120).toLowerCase().trim(); const r = linhaConta_(email); return { ok: true, status: 'ok', cofre: r.c && r.c.cofre ? String(r.c.cofre) : '' }; }
function cofreSalvar_(d) { const email = txt_(d.email, 120).toLowerCase().trim(), cf = String(d.cofre || ''); if (!emailOk_(email) || cf.length > 4000 || !/^\{"s":/.test(cf)) return { erro: 'dados inválidos' };
  const r = linhaConta_(email); if (r.c) r.sh.getRange(r.linha, 9).setValue(cf); else r.sh.appendRow([email, '', '', 'Criador', '', '', '', '', cf, new Date(), new Date(), 0]); return { ok: true, status: 'ok' }; }


/* ================= PAGAMENTOS: tabela única de quem pagou, quem está pendente e as condições (v7) =================
   Cada "Enviar comprovante" das páginas de pagamento cria uma linha "Comprovante enviado".
   Quando o professor confirma no app, a linha vira "Pago" (ou "Não recebido"); parcelas seguintes entram como "A vencer"
   e viram "Atrasado" depois do vencimento. Promoção de lançamento: os 30 primeiros Anual/Vitalício de 30/11 a 15/12/2026. */
const ABA_PAG = 'Pagamentos', COL_PAG = ['id','data','aluno','email','whatsapp','cidade','produto','plano','condicao','parcela','valor','situacao','vencimento','promocao','encontro presencial','confirmado em','obs'];
const PROMO = { nome: 'Lançamento 30 • acompanhamento 2027', inicio: '2026-11-30', fim: '2026-12-15', vagas: 30, planos: ['anual','vitalicio'],
  cidades: ['porto alegre','canoas','esteio','sapucaia do sul','sao leopoldo','novo hamburgo','viamao','guaiba'] };
const semAcento_ = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const idOk_ = v => /^[a-z0-9]{8,24}$/.test(String(v || ''));
function linhasPag_() { const sh = aba_(ABA_PAG, COL_PAG), v = sh.getDataRange().getValues(); return { sh, v }; }
function corPag_(sh) { try { const n = sh.getLastRow(); if (n < 2) return; const col = COL_PAG.indexOf('situacao') + 1, r = sh.getRange(2, col, n - 1, 1), v = r.getValues();
  r.setBackgrounds(v.map(x => [{ 'Pago': '#d4f5dd', 'Comprovante enviado': '#fff3c4', 'A vencer': '#e3edff', 'Atrasado': '#ffd6d6', 'Não recebido': '#ffd6d6' }[x[0]] || null])); } catch (e) {} }
function pagAviso_(d) {
  const email = txt_(d.email, 120).toLowerCase().trim(); if (!emailOk_(email) || !idOk_(d.id)) return { erro: 'dados inválidos' };
  const { sh, v } = linhasPag_(); if (v.some(r => r[0] === d.id)) return { ok: true, status: 'ja' };
  const tot = Math.max(1, Math.min(24, Number(d.tot) || 1)), i = Math.max(1, Math.min(tot, Number(d.i) || 1));
  sh.appendRow([d.id, new Date(), txt_(d.nome, 80), email, soDig_(d.whatsapp), txt_(d.cidade, 60), txt_(d.prod, 100), txt_(d.plano, 20),
    tot > 1 ? 'Parcelado ' + tot + 'x' : (d.k === 'ebook' ? 'E-book' : 'À vista'), tot > 1 ? i + '/' + tot : '', txt_(d.valor, 20), 'Comprovante enviado', '',
    '', '', '', [d.termos ? 'Termos de Uso ' + txt_(d.termos, 20) + ' aceitos' : 'Termos não informados', d.ciente ? 'ciente da regra do encontro presencial' : ''].filter(Boolean).join(' • ')]);
  corPag_(sh); return { ok: true, status: 'ok' };
}
function promoPara_(plano, cidade, quando, v) {
  const q = hoje_(quando); if (!PROMO.planos.includes(plano) || q < PROMO.inicio || q > PROMO.fim) return null;
  const ja = v.slice(1).filter(r => String(r[13] || '').indexOf(PROMO.nome) === 0 && (!r[9] || String(r[9]).split('/')[0] === '1')).length;
  if (ja >= PROMO.vagas) return null;
  return { nome: PROMO.nome + ' • vaga ' + (ja + 1) + '/' + PROMO.vagas, presencial: PROMO.cidades.includes(semAcento_(cidade)) ? 'Sim (região metropolitana)' : 'Não (só online)' };
}
function pagStatus_(d) {
  if (!idOk_(d.id)) return { erro: 'dados inválidos' };
  const { sh, v } = linhasPag_(); let i = v.findIndex(r => r[0] === d.id);
  if (i < 1) { pagAviso_(d); const w = linhasPag_(); i = w.v.findIndex(r => r[0] === d.id); if (i < 1) return { erro: 'não encontrado' }; return pagStatus_(d); }
  const r = v[i], ok = d.status === 'pago', parc = String(r[9] || ''), pri = !parc || parc.split('/')[0] === '1';
  r[11] = ok ? 'Pago' : 'Não recebido'; r[15] = ok ? new Date() : ''; if (d.vencimento) r[12] = d.vencimento;
  if (ok && pri && !r[13]) { const pr = promoPara_(String(r[7]), String(r[5]), r[1] instanceof Date ? r[1] : new Date(), v); if (pr) { r[13] = pr.nome; r[14] = pr.presencial; } }
  if (ok && !pri && !r[13]) { const prev = v.find(x => x[3] === r[3] && String(x[13] || '').indexOf(PROMO.nome) === 0); if (prev) { r[13] = prev[13]; r[14] = prev[14]; } }
  sh.getRange(i + 1, 1, 1, r.length).setValues([r]);
  const [a, b] = parc.split('/').map(Number);
  if (ok && a && b && a < b && /^\d{4}-\d{2}-\d{2}$/.test(d.prox || '')) {
    const idn = String(r[0]).slice(0, 18) + 'p' + (a + 1);
    if (!v.some(x => x[0] === idn)) sh.appendRow([idn, '', r[2], r[3], r[4], r[5], r[6], r[7], r[8], (a + 1) + '/' + b, r[10], 'A vencer', d.prox, r[13], r[14], '', '']);
  }
  corPag_(sh); return { ok: true, status: 'ok', promocao: r[13] || '', presencial: r[14] || '' };
}
function pagAtualizar_() { const { sh, v } = linhasPag_(), h = hoje_(); let mud = false;
  v.forEach((r, i) => { if (i && r[11] === 'A vencer' && fmt_(r[12]) && fmt_(r[12]) < h) { sh.getRange(i + 1, 12).setValue('Atrasado'); mud = true; } }); if (mud) corPag_(sh); }
function pagLista_() { pagAtualizar_(); const { v } = linhasPag_();
  const L = v.slice(1).map(r => ({ id: r[0], data: fmt_(r[1]), aluno: r[2], email: r[3], cidade: r[5], produto: r[6], plano: r[7], condicao: r[8], parcela: r[9], valor: r[10], situacao: r[11], vencimento: fmt_(r[12]), promocao: r[13], presencial: r[14] }));
  const vagas = L.filter(x => String(x.promocao).indexOf(PROMO.nome) === 0 && (!x.parcela || String(x.parcela).split('/')[0] === '1')).length;
  return { ok: true, status: 'ok', lista: L.reverse().slice(0, 300), promo: { nome: PROMO.nome, fim: PROMO.fim, vagas: PROMO.vagas, usadas: vagas } }; }
function secaoPagamentos_(sec) { try { pagAtualizar_(); const { v } = linhasPag_(), h = hoje_(), em3 = hoje_(new Date(Date.now() + 3 * 864e5));
  const it = (r, t) => '<li><b>' + r[2] + '</b> • ' + r[6] + (r[9] ? ' • parcela ' + r[9] : '') + ' • ' + r[10] + ' • ' + t + '</li>';
  const pend = v.slice(1).filter(r => r[11] === 'Comprovante enviado').map(r => it(r, 'comprovante enviado em ' + fmt_(r[1]) + ': confira e confirme pelo link no WhatsApp'));
  const venc = v.slice(1).filter(r => r[11] === 'A vencer' && fmt_(r[12]) <= em3).map(r => it(r, 'vence em ' + fmt_(r[12])));
  const atr = v.slice(1).filter(r => r[11] === 'Atrasado').map(r => it(r, 'venceu em ' + fmt_(r[12])));
  return sec('💰 Pagamentos aguardando a sua confirmação', pend) + sec('📅 Parcelas vencendo em até 3 dias', venc) + sec('⚠️ Parcelas atrasadas', atr); } catch (e) { return ''; } }
