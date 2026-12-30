# Semana Zero | Carreiras Policiais

Landing do evento de 4 de janeiro de 2027: aulas presenciais gratuitas em Caruaru, 110 vagas e 7 dias de plataforma.

Site estático, sem build e sem dependências. Para ver no computador: `npx serve .`

| Arquivo | O que tem |
|---|---|
| `dados.js` | Data, grupo, vagas restantes, inscrições abertas ou fechadas, vagas por estado |
| `index.html` | Textos e metadados |
| `abertura.js` | A abertura: os brasões batem na tela, a PM derruba o vidro e aparecem o leão e o nome Semana Zero (5 s, em canvas) |
| `script.js` | Dispara a abertura, contador, carrosséis, rolagem e formulário |
| `styles.css` | Visual, com as cores e fontes do siteCppemNovo |

## O que muda no dia a dia

**Mostrar quantas vagas restam:** em `dados.js`, troque `vagasRestantes: null` pelo número real de lugares livres. "Falta pouco para começar" vira "Restam 32 vagas" e as cadeiras ocupadas ficam apagadas. A tarja vermelha do topo acompanha: com 40 lugares ou menos ela passa a dizer "Só restam 40 vagas". O número não se atualiza sozinho.

**Mudar o ritmo da abertura:** os tempos, em segundos, estão nas primeiras linhas de `abertura.js`. Ela toca em toda entrada, menos para quem chega por link com `#` ou usa o aparelho com movimento reduzido. Mantenha as batidas a mais de meio segundo uma da outra, por causa dos clarões.

**Trocar fotos dos carrosséis:** listas `.fotos` (alunos) e `.salas` (aulas) no `index.html`. As classes `foto--pm` e `foto--prf` dão o destaque da PM e da PRF. Não precisa duplicar nada: o script fecha a volta.

**Rodapé:** links, redes e Central de Ajuda repetem o rodapé do siteCppemNovo (`site-footer.tsx` e `social-icons.tsx`). Mudou lá, mude também no `index.html`.

**As 110 vagas acabaram:** em `dados.js`, troque `inscricoesAbertas` para `false`. O formulário sai, entra o aviso de turma cheia e todos os botões passam a levar ao grupo.

**Mudou o número de um concurso:** edite a linha em `VAGAS`, no `dados.js`. Os totais de Polícia Civil e Penal são somados dali. Use `vagas: null` quando o número não foi divulgado.

**PM, PC e PRF são os destaques**, nessa ordem: abertura, topo, seção Carreiras (com a sirene), lista do formulário e fotos. A página fala em PM e PC, sem estado, porque o CPPEM prepara para concursos de vários estados. Os valores gravados são `PM` e `PC`; não troque sem mudar `api/inscricao.js`, `api/_plataforma.js` e o painel de TV.

**Os textos da PM, da PF e da PRF** ficam no `index.html`, nos painéis `#painel-pm`, `#painel-pf` e `#painel-prf`. Na PM e na PC, o número grande é a linha de Pernambuco do `dados.js` (`data-vagas="pm-PE"` e `"pc-PE"`). Número, data e soldo de um estado sempre levam o nome dele: nunca apresente como nacional. **Depois de 21/02/2027 (prova da PM de Pernambuco), revise o painel `#painel-pm` e a dúvida da Polícia Militar.** Os três destaques da PP também saem de lá: Pernambuco primeiro, depois os maiores.

**Mudou a data ou o horário:** `inicio` em `dados.js` controla os relógios. O texto "4 de janeiro" e "19h às 22h" aparece também em `index.html` e na imagem `public/og-semanazero-pm-pc.jpg`.

**Fundos:** ficam em `public/fundo`. Topo: `atirador` (o bgatirador do site). Carreiras: `operacao`. Fechamento: `leao`. O final `-m` é a versão de celular.

**Trocou uma imagem:** use um nome de arquivo novo. A pasta `public/` fica um ano em cache.

## Fontes das vagas (28/12/2026)

| Dado | Fonte |
|---|---|
| PM: PE (1.320 vagas, soldo, prova em 21/02/2027) | Edital 001/2026 no [Diário Oficial de PE, 29/09/2026](https://diariooficial.cepe.com.br/1/arquivos/resumoDiario/2026-09-29/2026-09-29E.pdf). Inscrições encerradas em 23/11/2026 |
| PC: MG, TO, PA. PP: SP, MS, PB, PA | [O Liberal, 21/12/2026](https://www.oliberal.com/concurso/concursos-policiais-tem-vagas-previstas-e-salarios-de-ate-r-25-mil-em-2027-1.1205500) |
| PC: PE, RN. PP: PE, AL, SE, CE | "Mapa dos concursos" no Notion do CPPEM |
| PF | [Gran Cursos](https://blog.grancursosonline.com.br/concurso-pf-previsao-de-novo-concurso-em-2027/) |
| PRF: 13 mil, 269 vagas, 1.000 cargos, subsídio | [Nova Concursos, 17/12/2026](https://www.novaconcursos.com.br/portal/concursos/concurso-prf/) |

**Sobre os 13 mil da PRF.** A Nova Concursos descreve o número como projeção institucional de expansão do efetivo, não como oferta de vagas em edital. O pedido formal em análise é de 533 vagas, sendo 269 de policial. Por isso a página diz "13 mil policiais na projeção de expansão da PRF". Não troque por "13 mil vagas" sem um documento que sustente.

## 7 dias de plataforma

Quem se inscreve recebe o acesso na hora, pelo servidor (`api/inscricao.js` chama `api/_plataforma.js`). Concurso ligado a cada curso, coluna do Notion, como refazer as pendências e como ligar em outra página: `docs/liberar-plataforma-7-dias.md`.

**Mudou o último dia do evento:** troque `FIM_DO_EVENTO` em `api/_plataforma.js`. É a data que a pessoa lê depois de se inscrever.

Testes, sem tocar na plataforma nem no Notion: `node --test`

## Formulário e rastreamento

- O GTM do servidor (`sgtm.cppem.com.br`) carrega a PixelX. Não adicione o loader direto nem `send_event`: o Lead contaria em dobro.
- Quem registra a conversão é a regra do painel, ligada ao `id` do `<form>` (`IPEyzyfmJhKQEYIXAlZH`). Não mude o `id`, o `name="lead_form"` nem os ids `lead_*`.
- Existe um único formulário. Todos os botões rolam até ele.
- O lead vai para o Apps Script compartilhado com `aba=CPPEM`. Outra chave cai em IGNORADOS. A coluna "Pagina URL" mostra que veio desta página.
- Antes de publicar: `node ../semanazero/validar-tracking.js . IPEyzyfmJhKQEYIXAlZH`
