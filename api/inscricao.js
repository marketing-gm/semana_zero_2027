/**
 * Recebe a inscrição da Semana Zero e grava no Notion
 * (banco "Semana Zero 2027 · Inscrições", na página Sistemas SITE).
 *
 * Função serverless da Vercel. O token do Notion fica só aqui, no servidor.
 * Variável obrigatória no projeto: NOTION_TOKEN (a mesma integração dos outros sites).
 * A planilha continua recebendo o lead direto da página: isto é um segundo destino.
 *
 * Ao mesmo tempo libera os 7 dias da plataforma (_plataforma.js). O Notion é o principal:
 * plataforma fora do ar, lenta ou sem chave não impede a inscrição de ser gravada.
 */
const { liberar, mensagem, registro, refazer } = require('./_plataforma');

const DATA_SOURCE_ID = process.env.NOTION_SEMANA_ZERO_DATA_SOURCE_ID || '445bbae8-074c-819a-ae43-000b95374809';
/* lista fechada: o Notion cria opção nova no select para qualquer texto que receba */
const CONCURSOS = ['PM', 'PC', 'PF', 'PRF', 'PP'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const limpa = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const texto = (v) => (v ? [{ type: 'text', text: { content: v } }] : []);

/* mesma conta da página: o "+55" da máscara sai antes de contar os dígitos */
function celular(v) {
  const d = v.replace(/^\+\s*55\s*/, '').replace(/\D/g, '');
  return d.length === 11 && d[2] === '9';
}

function leCorpo(req) {
  if (typeof req.body !== 'string') return req.body || {};
  try { return JSON.parse(req.body) || {}; } catch { return {}; }
}

function outraOrigem(req) {
  const origem = req.headers.origin;
  if (!origem) return false;
  try { return new URL(origem).host !== (req.headers['x-forwarded-host'] || req.headers.host); } catch { return true; }
}

const notion = (caminho, method, corpo, espera) => fetch(`https://api.notion.com/v1/${caminho}`, {
  method,
  headers: { Authorization: `Bearer ${process.env.NOTION_TOKEN}`, 'Notion-Version': '2025-09-03', 'Content-Type': 'application/json' },
  body: JSON.stringify(corpo),
  ...(espera && { signal: AbortSignal.timeout(espera) }),
});

/* Resultado na coluna "Plataforma" (tipo Texto). Vai num segundo passo para que a falta
   da coluna nunca derrube a inscrição: sem ela, sobra só o log, que dura 1 hora no plano atual. */
async function anota(paginaId, resultado) {
  let gravado = false;
  if (paginaId) {
    try {
      const r = await notion(`pages/${paginaId}`, 'PATCH', { properties: { Plataforma: { rich_text: texto(registro(resultado)) } } }, 3000);
      gravado = r.ok;
    } catch { /* o log abaixo conta */ }
  }
  /* sem nome, e-mail nem telefone: a página do Notion identifica a pessoa para a equipe */
  const { situacao, motivo, http, tentativas } = resultado;
  const linha = JSON.stringify({ situacao, motivo, http, tentativas, pagina: paginaId, gravado });
  if (situacao === 'liberado' || situacao === 'ja_cadastrado') console.log('[plataforma]', linha);
  else console.error('[plataforma]', linha);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }
  if (outraOrigem(req)) return res.status(403).json({ ok: false });

  const corpo = leCorpo(req);
  const nome = limpa(corpo.nome, 120), email = limpa(corpo.email, 160), telefone = limpa(corpo.telefone, 30);
  if (nome.length < 3 || !EMAIL.test(email) || !celular(telefone)) return res.status(400).json({ ok: false });

  if (!process.env.NOTION_TOKEN) {
    console.error('[semana-zero] NOTION_TOKEN não configurado.');
    return res.status(500).json({ ok: false });
  }

  const pagina = limpa(corpo.pagina, 1500);
  /* sem concurso (página antiga aberta) ou com valor fora da lista, a inscrição entra do mesmo jeito */
  const concurso = CONCURSOS.includes(corpo.concurso) ? corpo.concurso : null;
  /* todo navegador manda Origin num POST; sem ele é script, e script não cria conta */
  const liberacao = req.headers.origin
    ? liberar({ nome, email, telefone, concurso, ip: req.headers['x-real-ip'] })
    : Promise.resolve(refazer('pedido não veio da página'));
  let paginaId = null;
  try {
    const r = await notion('pages', 'POST', {
      parent: { type: 'data_source_id', data_source_id: DATA_SOURCE_ID },
      properties: {
        Nome: { title: texto(nome) },
        WhatsApp: { phone_number: telefone },
        Email: { email },
        Concurso: { select: concurso ? { name: concurso } : null },
        Status: { select: { name: 'Novo' } },
        Origem: { rich_text: texto(limpa(corpo.utm_source, 200)) },
        Campanha: { rich_text: texto(limpa(corpo.utm_campaign, 200)) },
        'Página': { url: /^https?:\/\//.test(pagina) ? pagina : null },
      },
    });
    if (!r.ok) throw new Error(`Notion respondeu ${r.status}`);
    paginaId = (await r.json()).id;
  } catch (erro) {
    console.error('[semana-zero] Falha ao gravar:', erro instanceof Error ? erro.message : 'erro desconhecido');
  }
  const resultado = await liberacao;
  await anota(paginaId, resultado);
  return res.status(paginaId ? 200 : 502).json({ ok: Boolean(paginaId), plataforma: { situacao: resultado.situacao, mensagem: mensagem(resultado) } });
};
