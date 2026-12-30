/**
 * Libera os 7 dias grátis da plataforma do CPPEM para quem se cadastra numa página.
 * O "_" no nome impede a Vercel de publicar este arquivo como endereço.
 * Como ligar em outra página: docs/liberar-plataforma-7-dias.md
 *
 * Variável obrigatória no projeto: PLATAFORMA_API_KEY. Sem ela nada é chamado e
 * o cadastro da página segue normal.
 * liberar() nunca lança erro: devolve sempre { situacao, ... }.
 */
const API = 'https://api-plataforma.cppem.com.br/public/landing/alunos';
/* endereço desta página, liberado pelo fornecedor. Outra página usa o dela, depois de liberado */
const ORIGEM = 'https://semana-zero.cppem.com.br';

/* Último dia do evento. A pessoa lê esta data quando a plataforma devolve um prazo menor,
   porque o acesso será estendido até aqui. Página sem evento: deixe ''. */
const FIM_DO_EVENTO = '2027-01-08';

/* cursos ativos informados pelo fornecedor em 29/12/2026; o da Polícia Federal veio do dono no mesmo dia */
const CURSOS = {
  'PM PE': '1624571d-354c-451b-acbd-ac3e15c63569',
  'PM AL 2026': '24d5b740-a53a-4523-ad11-b6f50dae9245',
  'PMPE + CBMPE': '9b17adfc-bf55-4791-bdb6-a871203b9662',
  'Bombeiros PE': 'ef832303-0618-474c-b385-1ef972759ddb',
  'Polícia Civil PE': '2714d69a-a0e4-4382-a566-7378f851bf16',
  'Polícia Penal PE': 'db4418ab-86f8-4943-9ced-aac5dc8421c1',
  'PCPE + PPPE': '6a19347b-0881-4674-8647-76bd7675a482',
  'Polícia Civil AL': '1ef2dccd-0073-4788-b9d7-b2f34b54653f',
  'PM PB': '464d4ada-6b31-42ea-868a-0d6cc85a3757',
  'PRF Administrativo': '6049222d-8d7d-485f-9228-f52668ad9ab0',
  'Perito básico': 'e1702575-5b83-4b3e-aaf7-6e6b30227d54',
  'Polícia Federal': '6f4c1ccf-6ab4-4057-a963-5a998a3dde83',
};

/* Único lugar que liga o concurso do formulário ao curso (confirmado em 29/12/2026).
   null = sem o ID do curso: a inscrição entra e o acesso fica pendente.
   Não chute um curso: depois da conta criada, a API responde 409 e não troca. */
const CURSO_DO_CONCURSO = {
  PM: 'PM PE', /* só PM; o unificado com Bombeiros é 'PMPE + CBMPE' */
  PC: 'Polícia Civil PE',
  PF: 'Polícia Federal',
  PRF: 'PRF Administrativo',
  PP: 'Polícia Penal PE',
};

const ESPERA_MS = 4000, PAUSA_MS = 300;
/* o fornecedor aceita 20 chamadas por minuto somando todo mundo; um só IP não pode gastar tudo */
const POR_IP = 10, JANELA_MS = 60000;
/* falhas em que o pedido nem saiu daqui: com certeza não criaram conta */
const NEM_SAIU = ['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'UND_ERR_CONNECT_TIMEOUT'];

const usos = new Map();
function passouDoLimite(ip) {
  const agora = Date.now();
  for (const [k, u] of usos) if (agora - u.inicio >= JANELA_MS) usos.delete(k);
  const u = usos.get(ip) || { inicio: agora, vezes: 0 };
  u.vezes += 1; usos.set(ip, u);
  return u.vezes > POR_IP;
}

/* DDD + número, sem 55. Só tira o 55 quando ele sobra, porque 55 também é DDD */
function soTelefone(v) {
  const d = String(v || '').replace(/\D/g, '');
  return d.length === 13 && d.startsWith('55') ? d.slice(2) : d;
}

const refazer = (motivo, extra) => ({ situacao: 'refazer', motivo, ...extra });

async function chama(dados, chave) {
  const r = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': chave, Origin: ORIGEM },
    body: JSON.stringify(dados),
    redirect: 'manual', /* a chave não segue para outro endereço */
    signal: AbortSignal.timeout(ESPERA_MS),
  });
  const texto = await r.text();
  let corpo = {};
  try { corpo = JSON.parse(texto) || {}; } catch { /* resposta que não é JSON */ }
  return { http: r.status, corpo };
}

/* { nome, email, telefone, concurso, ip } */
async function liberar(pedido) {
  const chave = (process.env.PLATAFORMA_API_KEY || '').trim();
  const nome = String(pedido.nome || '').trim().replace(/\s+/g, ' ').slice(0, 150);
  const email = String(pedido.email || '').replace(/\s/g, '').toLowerCase();
  const telefone = soTelefone(pedido.telefone);
  const course_id = Object.hasOwn(CURSO_DO_CONCURSO, pedido.concurso) ? CURSOS[CURSO_DO_CONCURSO[pedido.concurso]] : undefined;

  if (!chave) return refazer('chave não configurada');
  if (!course_id) return refazer('sem curso');
  if (email.includes('+')) return { situacao: 'email_com_mais', motivo: 'e-mail com +, pedir outro' };
  if (!/^[1-9]{2}9\d{8}$/.test(telefone)) return refazer('telefone inválido');
  if (passouDoLimite(pedido.ip || 'sem ip')) return refazer('muitos cadastros do mesmo endereço em 1 minuto');

  let talvezCriou = false, falha;
  for (let tentativas = 1; tentativas <= 2; tentativas++) {
    if (tentativas === 2) await new Promise((ok) => setTimeout(ok, PAUSA_MS));
    let r;
    try {
      r = await chama({ nome, email, telefone, course_id }, chave);
    } catch (erro) {
      if (!NEM_SAIU.includes(erro?.cause?.code)) talvezCriou = true;
      falha = refazer(erro?.name === 'TimeoutError' ? 'a plataforma demorou' : 'sem conexão com a plataforma', { tentativas });
      continue;
    }
    const { http, corpo } = r;
    if (http === 201) {
      /* a resposta real vem como { success, data: { id, trial_ends_at }, timestamp } */
      const conta = corpo.data || corpo;
      const ate = new Date(typeof conta.trial_ends_at === 'string' ? conta.trial_ends_at : NaN);
      return { situacao: 'liberado', http, tentativas, ate: ate > new Date() ? ate : null, id: typeof conta.id === 'string' ? conta.id : null };
    }
    /* 409 depois de uma resposta perdida: pode ser a conta que a primeira tentativa criou */
    if (http === 409) return { situacao: talvezCriou ? 'conferir' : 'ja_cadastrado', http, tentativas };
    /* recusa clara, inclusive 429: repetir agora daria o mesmo e gastaria o limite */
    if (http >= 400 && http < 500) return refazer(`recusado (HTTP ${http})`, { http, tentativas, detalhe: [].concat(corpo.message || []).join('; ').slice(0, 300) });
    talvezCriou = true;
    falha = refazer(`resposta inesperada (HTTP ${http})`, { http, tentativas });
  }
  return falha;
}

const data = (d, opcoes) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Recife', ...opcoes }).format(d);

/* o maior entre o prazo real e o fim do evento, como AAAA-MM-DD no dia de Recife; '' = não sabemos */
function diaMostrado(ate) {
  const dia = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const real = ate ? dia(ate) : '';
  return real < FIM_DO_EVENTO && dia(new Date()) <= FIM_DO_EVENTO ? FIM_DO_EVENTO : real;
}

/* o que a pessoa lê. Não diz como entrar: o fornecedor ainda não informou */
function mensagem(r) {
  if (r.situacao === 'liberado') {
    const dia = diaMostrado(r.ate);
    if (!dia) return 'Seus 7 dias de plataforma estão liberados.';
    const d = new Date(`${dia}T12:00:00-03:00`);
    return `Sua plataforma está liberada até ${data(d, { weekday: 'long' }).replace('-feira', '')}, ${data(d, { day: 'numeric', month: 'long' })}.`;
  }
  if (r.situacao === 'ja_cadastrado') return 'Este e-mail já tem cadastro na plataforma. Entre com a conta que você já usa.';
  if (r.situacao === 'conferir') return 'Este e-mail já está cadastrado na plataforma. A equipe vai conferir a liberação do seu acesso.';
  if (r.situacao === 'email_com_mais') return 'Sua inscrição está confirmada. A plataforma não aceita e-mail com o sinal +, então seu acesso será liberado depois, com outro e-mail.';
  return 'Sua inscrição está confirmada. O acesso à plataforma será liberado depois.';
}

/* o que a equipe lê na coluna "Plataforma" do Notion. Filtrar por "Refazer" ou "Conferir".
   A data aqui é sempre a REAL da plataforma: é por ela que se sabe quem falta estender. */
function registro(r) {
  if (r.situacao === 'liberado') return `Liberado${r.ate ? ` até ${data(r.ate, { day: '2-digit', month: '2-digit', year: 'numeric' })}` : ', sem data informada'}${r.id ? ` · id ${r.id.slice(0, 60)}` : ''}`;
  if (r.situacao === 'ja_cadastrado') return 'Já tinha conta';
  if (r.situacao === 'conferir') return 'Conferir: a conta existe, mas a resposta da criação se perdeu';
  return `Refazer: ${r.motivo}${r.detalhe ? ` · ${r.detalhe}` : ''}`;
}

module.exports = { liberar, mensagem, registro, refazer, CURSOS, CURSO_DO_CONCURSO };
