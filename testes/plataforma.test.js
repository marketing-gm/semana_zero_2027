/* node --test   Nada aqui sai do computador: o fetch é desviado para um servidor falso. */
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const CHAVE = 'chave-falsa-de-teste', ORIGEM = 'https://semana-zero.cppem.com.br', TOKEN = 'token-falso';
const amanha = new Date(Date.now() + 7 * 864e5);
let porta, servidor, plataforma, notion, roteiro, notionCai, semColuna, logs, atrasoNotion, demoraMs;
const real = globalThis.fetch, consoleReal = { log: console.log, error: console.error };

const R = {
  /* formato visto na API de verdade em 29/12/2026 */
  201: [201, { success: true, data: { id: 'aluno-1', trial_ends_at: amanha.toISOString() }, timestamp: new Date().toISOString() }],
  409: [409, { message: 'E-mail já cadastrado', statusCode: 409 }],
  429: [429, { message: 'ThrottlerException: Too Many Requests', statusCode: 429 }],
  500: [500, { message: 'erro' }],
};

before(async () => {
  servidor = http.createServer((q, r) => {
    let t = ''; q.on('data', (x) => { t += x; }); q.on('end', () => {
      const corpo = JSON.parse(t);
      const responde = (http_, c, tipo = 'application/json') => { r.writeHead(http_, { 'content-type': tipo }); r.end(typeof c === 'string' ? c : JSON.stringify(c)); };
      if (q.url.startsWith('/notion/')) {
        notion.push({ metodo: q.method, url: q.url, corpo, auth: q.headers.authorization });
        if (notionCai) return responde(503, {});
        if (q.method === 'PATCH' && semColuna) return responde(400, { code: 'validation_error', message: 'Plataforma is not a property that exists.' });
        return setTimeout(() => responde(200, { id: 'pagina-1' }), atrasoNotion);
      }
      plataforma.push({ metodo: q.method, corpo, origem: q.headers.origin, chave: q.headers['x-api-key'], bruto: q.rawHeaders });
      const passo = roteiro[Math.min(plataforma.length - 1, roteiro.length - 1)];
      if (passo === 'demora') return setTimeout(() => responde(...R[201]), demoraMs);
      if (passo === 'cai') return q.socket.destroy();
      responde(...passo);
    });
  });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  porta = servidor.address().port;
  globalThis.fetch = (u, o) => {
    if (u === 'https://api-plataforma.cppem.com.br/public/landing/alunos') return real(`http://127.0.0.1:${porta}/plataforma`, o);
    if (u.startsWith('https://api.notion.com/')) return real(u.replace('https://api.notion.com', `http://127.0.0.1:${porta}/notion`), o);
    throw new Error(`endereço inesperado no teste: ${u}`);
  };
});
after(() => { globalThis.fetch = real; Object.assign(console, consoleReal); servidor.closeAllConnections(); servidor.close(); });

let handler, modulo;
beforeEach(() => {
  plataforma = []; notion = []; roteiro = [R[201]]; notionCai = semColuna = false; logs = []; atrasoNotion = 0; demoraMs = 6000;
  process.env.NOTION_TOKEN = TOKEN; process.env.PLATAFORMA_API_KEY = CHAVE;
  console.log = console.error = (...a) => logs.push(a.join(' '));
  for (const k of Object.keys(require.cache)) if (/[\\/]api[\\/]/.test(k)) delete require.cache[k]; /* zera o limite por IP */
  handler = require('../api/inscricao.js'); modulo = require('../api/_plataforma.js');
});

const LEAD = { nome: '  Maria  Souza ', email: 'Maria@Exemplo.COM ', telefone: '+55 (81) 98888-7777', concurso: 'PC', pagina: ORIGEM + '/' };
async function envia(corpo = {}, cab = {}) {
  const req = { method: 'POST', headers: { host: 'semana-zero.cppem.com.br', origin: ORIGEM, 'x-real-ip': '203.0.113.7', ...cab }, body: { ...LEAD, ...corpo } };
  if (cab.origin === null) delete req.headers.origin;
  const res = { setHeader() {}, status(c) { this.codigo = c; return this; }, json(j) { this.corpo = j; return this; } };
  const t0 = Date.now(); await handler(req, res);
  /* vale para todo cenário: nada pessoal nem segredo em log ou resposta */
  const saida = logs.join('\n') + JSON.stringify(res.corpo);
  for (const p of [CHAVE, TOKEN, 'maria', 'souza', '98888', '988887777']) assert.ok(!saida.toLowerCase().includes(p), `vazou "${p}"`);
  return { ...res, ms: Date.now() - t0 };
}
const criadas = () => notion.filter((n) => n.metodo === 'POST');
const coluna = () => notion.find((n) => n.metodo === 'PATCH')?.corpo.properties.Plataforma.rich_text[0].text.content;
function leadSalvo(r) { assert.equal(r.codigo, 200); assert.equal(r.corpo.ok, true); assert.equal(criadas().length, 1); }

test('201: libera, manda o contrato certo e grava o Notion como antes', async () => {
  const r = await envia(); leadSalvo(r);
  assert.equal(r.corpo.plataforma.situacao, 'liberado');
  assert.match(r.corpo.plataforma.mensagem, /^Sua plataforma está liberada até [a-zç]+, \d{1,2} de \S+\.$/);
  assert.equal(plataforma.length, 1);
  const p = plataforma[0];
  assert.deepEqual(p.corpo, { nome: 'Maria Souza', email: 'maria@exemplo.com', telefone: '81988887777', course_id: '2714d69a-a0e4-4382-a566-7378f851bf16' });
  assert.equal(p.origem, ORIGEM); assert.equal(p.chave, CHAVE);
  assert.equal(p.bruto.filter((x) => x.toLowerCase() === 'origin').length, 1);
  assert.match(coluna(), /^Liberado até \d\d\/\d\d\/\d{4} · id aluno-1$/);
  const n = criadas()[0].corpo;
  assert.deepEqual(Object.keys(n.properties), ['Nome', 'WhatsApp', 'Email', 'Concurso', 'Status', 'Origem', 'Campanha', 'Página']);
  assert.equal(n.properties.WhatsApp.phone_number, '+55 (81) 98888-7777');
  assert.equal(n.properties.Email.email, 'Maria@Exemplo.COM');
});

test('data mostrada: a do evento ou a real, se for depois; o Notion guarda sempre a real', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-29T17:00:00-03:00') });
  const casos = [
    ['2027-01-05T20:00:00Z', 'sexta, 8 de janeiro', 'Liberado até 05/01/2027'],
    ['2027-01-09T02:59:00Z', 'sexta, 8 de janeiro', 'Liberado até 08/01/2027'], /* 23h59 de 8/1 em Recife */
    ['2027-01-09T03:01:00Z', 'sábado, 9 de janeiro', 'Liberado até 09/01/2027'], /* 00h01 de 9/1 */
    ['2027-01-11T20:00:00Z', 'segunda, 11 de janeiro', 'Liberado até 11/01/2027'],
    [null, 'sexta, 8 de janeiro', 'Liberado, sem data informada'],
  ];
  for (const [fim, lido, coluna] of casos) {
    const r = { situacao: 'liberado', ate: fim && new Date(fim) };
    assert.equal(modulo.mensagem(r), `Sua plataforma está liberada até ${lido}.`); assert.equal(modulo.registro(r), coluna);
  }
  t.mock.timers.setTime(Date.parse('2027-01-09T12:00:00-03:00'));
  assert.equal(modulo.mensagem({ situacao: 'liberado', ate: null }), 'Seus 7 dias de plataforma estão liberados.', 'evento já passou: não mostra data vencida');
});

test('201 sem data ou com corpo quebrado: liberado, sem repetir', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-29T17:00:00-03:00') });
  for (const c of [{}, { success: true, data: null }, { data: {} }, { trial_ends_at: 'xx' }, { trial_ends_at: '2020-01-01' }, '<html>']) {
    plataforma = []; notion = []; roteiro = [[201, c]];
    const r = await envia(); leadSalvo(r);
    assert.equal(r.corpo.plataforma.mensagem, 'Sua plataforma está liberada até sexta, 8 de janeiro.'); assert.match(coluna(), /^Liberado, sem data informada/); assert.equal(plataforma.length, 1);
  }
});

for (const [codigo, message] of [[400, ['nome curto', 'E-mail inválido']], [400, 'E-mail inválido: não é permitido'], [401, 'API key inválida ou ausente'], [403, 'Origem não permitida'], [404, 'Curso'], [429, 'Too Many Requests']]) {
  test(`${codigo} (message em ${Array.isArray(message) ? 'lista' : 'texto'}): lead salvo, uma chamada, pendência anotada`, async () => {
    roteiro = [[codigo, { message, statusCode: codigo }]];
    const r = await envia(); leadSalvo(r);
    assert.equal(plataforma.length, 1); assert.equal(r.corpo.plataforma.situacao, 'refazer');
    assert.equal(r.corpo.plataforma.mensagem, 'Sua inscrição está confirmada. O acesso à plataforma será liberado depois.');
    assert.equal(coluna(), `Refazer: recusado (HTTP ${codigo}) · ${[].concat(message).join('; ')}`);
    assert.ok(!JSON.stringify(r.corpo).includes([].concat(message)[0]));
  });
}

test('409 de primeira: já tinha conta, sem prometer 7 dias', async () => {
  roteiro = [R[409]]; const r = await envia(); leadSalvo(r);
  assert.equal(r.corpo.plataforma.situacao, 'ja_cadastrado'); assert.doesNotMatch(r.corpo.plataforma.mensagem, /7 dias|liberad/); assert.equal(coluna(), 'Já tinha conta'); assert.equal(plataforma.length, 1);
});
test('500 e depois 201: uma nova tentativa resolve', async () => { roteiro = [R[500], R[201]]; const r = await envia(); leadSalvo(r); assert.equal(r.corpo.plataforma.situacao, 'liberado'); assert.equal(plataforma.length, 2); });
test('500 sempre: para na segunda', async () => { roteiro = [R[500]]; const r = await envia(); leadSalvo(r); assert.equal(plataforma.length, 2); assert.equal(coluna(), 'Refazer: resposta inesperada (HTTP 500)'); });
test('conexão cai e depois 409: conferir, porque a conta pode ser da primeira tentativa', async () => { roteiro = ['cai', R[409]]; const r = await envia(); leadSalvo(r); assert.equal(r.corpo.plataforma.situacao, 'conferir'); assert.match(coluna(), /^Conferir/); });
test('200 com página HTML: não é tratado como liberado', async () => { roteiro = [[200, '<html>manutenção</html>', 'text/html']]; const r = await envia(); leadSalvo(r); assert.equal(r.corpo.plataforma.situacao, 'refazer'); assert.equal(plataforma.length, 2); });
test('demora nas duas vezes: desiste em menos de 9 s e o lead está salvo desde o começo', async () => {
  roteiro = ['demora']; const p = envia(); await new Promise((ok) => setTimeout(ok, 500));
  assert.equal(criadas().length, 1, 'Notion não espera a plataforma');
  const r = await p; leadSalvo(r); assert.ok(r.ms > 8000 && r.ms < 9000, `${r.ms} ms`); assert.equal(coluna(), 'Refazer: a plataforma demorou'); assert.equal(plataforma.length, 2);
});
test('servidor fora do ar: lead salvo', async () => {
  const f = globalThis.fetch; globalThis.fetch = (u, o) => (u.includes('api-plataforma') ? real('http://127.0.0.1:1/', o) : f(u, o));
  try { const r = await envia(); leadSalvo(r); assert.equal(coluna(), 'Refazer: sem conexão com a plataforma'); } finally { globalThis.fetch = f; }
});

test('sem chave: não chama e o lead entra', async () => { delete process.env.PLATAFORMA_API_KEY; const r = await envia(); leadSalvo(r); assert.equal(plataforma.length, 0); assert.equal(coluna(), 'Refazer: chave não configurada'); });
test('sem a coluna no Notion: tudo segue e o log aponta a página', async () => { semColuna = true; roteiro = [R[429]]; const r = await envia(); leadSalvo(r); assert.match(logs.join(), /"situacao":"refazer".*"http":429.*"pagina":"pagina-1","gravado":false/); });
test('Notion fora do ar: 502 como antes, e a plataforma ainda responde à pessoa', async () => { notionCai = true; const r = await envia(); assert.equal(r.codigo, 502); assert.equal(r.corpo.ok, false); assert.equal(r.corpo.plataforma.situacao, 'liberado'); });

test('e-mail com +: não chama, explica e anota', async () => { const r = await envia({ email: 'fulano+x@exemplo.com' }); leadSalvo(r); assert.equal(plataforma.length, 0); assert.match(r.corpo.plataforma.mensagem, /sinal \+/); assert.equal(coluna(), 'Refazer: e-mail com +, pedir outro'); });
test('telefone que passa na página mas tem DDD impossível: lead salvo, plataforma não', async () => { const r = await envia({ telefone: '(00) 98888-7777' }); leadSalvo(r); assert.equal(plataforma.length, 0); assert.equal(coluna(), 'Refazer: telefone inválido'); });
test('DDD 55 não é confundido com o código do país', async () => { await envia({ telefone: '(55) 98888-7777' }); assert.equal(plataforma[0].corpo.telefone, '55988887777'); });

test('PMPE (valor PM): grava no Notion e libera o curso Polícia Militar de Pernambuco', async () => {
  const r = await envia({ concurso: 'PM' }); leadSalvo(r);
  assert.equal(criadas()[0].corpo.properties.Concurso.select.name, 'PM');
  assert.equal(plataforma.length, 1); assert.equal(plataforma[0].corpo.course_id, '1624571d-354c-451b-acbd-ac3e15c63569');
  assert.equal(r.corpo.plataforma.situacao, 'liberado');
});
test('concurso gravado: os cinco valores do formulário entram; fora da lista vira vazio', async () => {
  for (const c of ['PM', 'PC', 'PRF', 'PF', 'PP', 'PMPE']) { notion = []; await envia({ concurso: c }); assert.equal(criadas()[0].corpo.properties.Concurso.select?.name ?? null, c === 'PMPE' ? null : c); }
});

test('mapa: PM, PC, PF, PRF e PP têm curso; vazio e valor inventado não chamam', async () => {
  const espera = { PC: '2714d69a-a0e4-4382-a566-7378f851bf16', PRF: '6049222d-8d7d-485f-9228-f52668ad9ab0', PP: 'db4418ab-86f8-4943-9ced-aac5dc8421c1', PF: '6f4c1ccf-6ab4-4057-a963-5a998a3dde83', PM: '1624571d-354c-451b-acbd-ac3e15c63569', '': null, constructor: null, '1624571d-354c-451b-acbd-ac3e15c63569': null };
  for (const [concurso, id] of Object.entries(espera)) {
    plataforma = []; notion = []; const r = await envia({ concurso, course_id: 'e1702575-5b83-4b3e-aaf7-6e6b30227d54' }); leadSalvo(r);
    if (!id) assert.equal(coluna(), 'Refazer: sem curso');
    assert.equal(plataforma[0]?.corpo.course_id ?? null, id, concurso);
  }
  assert.equal(Object.keys(modulo.CURSOS).length, 12);
  for (const c of Object.values(modulo.CURSO_DO_CONCURSO)) if (c) assert.ok(modulo.CURSOS[c]);
});

test('sem Origin (script): lead como antes, sem criar conta', async () => { const r = await envia({}, { origin: null }); leadSalvo(r); assert.equal(plataforma.length, 0); });
test('origem de outro site: 403 e nada sai', async () => { const r = await envia({}, { origin: 'https://example.com' }); assert.equal(r.codigo, 403); assert.equal(plataforma.length + notion.length, 0); });
test('limite por IP: a 11ª do minuto não chama a plataforma, mas entra no Notion; outro IP segue', async () => {
  for (let i = 0; i < 12; i++) await envia();
  assert.equal(plataforma.length, 10); assert.equal(criadas().length, 12);
  await envia({}, { 'x-real-ip': '203.0.113.8' }); assert.equal(plataforma.length, 11);
});
