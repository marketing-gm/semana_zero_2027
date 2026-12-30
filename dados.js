/* =========================================================
   SEMANA ZERO | CARREIRAS POLICIAIS
   Tudo o que muda sem mexer em layout mora aqui: evento, formulário e vagas.
   A página soma sozinha os totais de Polícia Civil e Polícia Penal.
   ========================================================= */

window.EVENTO = {
  inicio: '2027-01-04T19:00:00-03:00',

  vagas: 110,

  /* ESCASSEZ. Enquanto for null, a seção das 110 vagas mostra "Falta pouco para
     começar" com o relógio, que é verdade em qualquer dia antes do evento.
     Coloque o número REAL de lugares livres (ex.: 32) e ela passa a mostrar
     "Restam 32 vagas", com as cadeiras já ocupadas apagadas. */
  vagasRestantes: null,

  /* Troque para false quando as 110 vagas acabarem: o formulário some e entra
     o aviso de turma cheia com o link do grupo. */
  inscricoesAbertas: true,

  /* Para onde a pessoa vai depois de se inscrever (grupo de avisos). */
  grupo: 'https://links.cppem.com.br/gp-s0',

  /* Backend compartilhado do CPPEM. `aba` precisa continuar "CPPEM": chave não
     cadastrada no Apps Script cai em IGNORADOS e o lead some de vista. */
  endpoint: 'https://script.google.com/macros/s/AKfycbxdFplWVSfhTjvyIA7HIWb645xRjGNhBVhTdTf5UMjo0lSpW_A_jCuys0qB4uImKXPQ/exec',
  aba: 'CPPEM',
  produto: 'Semana Zero Carreiras Policiais',

  /* Identificador do painel da PixelX. É o mesmo valor do id do <form>. */
  pixelxId: 'IPEyzyfmJhKQEYIXAlZH'
};

/* ---------------------------------------------------------
   VAGAS NO RADAR DE 2027
   `vagas: null` = número ainda não divulgado (não entra na soma).
   Fontes: "Mapa dos concursos" do Notion (o mesmo do site) e
   O Liberal, 21/12/2026. A origem de cada linha está no README.
   --------------------------------------------------------- */
window.VAGAS = {
  /* 1.250 de soldado e 70 de oficial (Edital 001/2026). Inscrições encerradas */
  pm: [
    { uf: 'PE', nome: 'Pernambuco', vagas: 1320, status: 'Edital publicado, prova prevista para 21 de fevereiro de 2027' }
  ],
  pc: [
    { uf: 'MG', nome: 'Minas Gerais',        vagas: 3000, status: 'Autorizado' },
    { uf: 'PE', nome: 'Pernambuco',          vagas: 1315, status: 'Edital publicado, provas em março de 2027' },
    { uf: 'TO', nome: 'Tocantins',           vagas: 452,  status: 'Banca definida: Cebraspe' },
    { uf: 'PA', nome: 'Pará',                vagas: 100,  status: 'Comissão formada' },
    { uf: 'RN', nome: 'Rio Grande do Norte', vagas: null, status: 'Previsto' }
  ],
  pp: [
    { uf: 'SP', nome: 'São Paulo',          vagas: 2200, status: 'Previsto' },
    { uf: 'PB', nome: 'Paraíba',            vagas: 1000, status: 'Banca definida: Idecan' },
    { uf: 'MS', nome: 'Mato Grosso do Sul', vagas: 1000, status: 'Solicitado' },
    { uf: 'PE', nome: 'Pernambuco',         vagas: 700,  status: 'Banca definida: Cebraspe' },
    { uf: 'AL', nome: 'Alagoas',            vagas: 350,  status: 'Solicitado' },
    { uf: 'PA', nome: 'Pará',               vagas: 160,  status: 'Solicitado' },
    { uf: 'SE', nome: 'Sergipe',            vagas: 150,  status: 'Previsto' },
    { uf: 'CE', nome: 'Ceará',              vagas: null, status: 'Previsto' }
  ]
};

/* Soma e quantidade de estados com número divulgado. */
window.somaVagas = function (lista) {
  return lista.reduce(function (r, l) {
    return l.vagas ? { total: r.total + l.vagas, estados: r.estados + 1 } : r;
  }, { total: 0, estados: 0 });
};
