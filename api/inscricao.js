/**
 * Recebe a inscrição da Semana Zero e grava no Notion
 * (banco "Semana Zero 2027 · Inscrições", na página Sistemas SITE).
 *
 * Função serverless da Vercel. O token do Notion fica só aqui, no servidor.
 * Variável obrigatória no projeto: NOTION_TOKEN (a mesma integração dos outros sites).
 * A planilha continua recebendo o lead direto da página: isto é um segundo destino.
 */
const DATA_SOURCE_ID = process.env.NOTION_SEMANA_ZERO_DATA_SOURCE_ID || '445bbae8-074c-819a-ae43-000b95374809';
/* lista fechada: o Notion cria opção nova no select para qualquer texto que receba */
const CONCURSOS = ['PC', 'PF', 'PRF', 'PP'];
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
  try {
    const r = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.NOTION_TOKEN}`, 'Notion-Version': '2025-09-03', 'Content-Type': 'application/json' },
      body: JSON.stringify({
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
      }),
    });
    if (!r.ok) throw new Error(`Notion respondeu ${r.status}`);
    return res.status(200).json({ ok: true });
  } catch (erro) {
    console.error('[semana-zero] Falha ao gravar:', erro instanceof Error ? erro.message : 'erro desconhecido');
    return res.status(502).json({ ok: false });
  }
};
