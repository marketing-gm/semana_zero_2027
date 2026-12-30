# Liberar 7 dias da plataforma num cadastro

Serve para qualquer página que peça **nome, telefone, e-mail e concurso**.

```
formulário → função do site (servidor) → Notion (sempre)
                                       → plataforma (7 dias)
```

O navegador nunca fala com a plataforma: a chave ficaria à vista de qualquer visitante.

## Antes de começar: o domínio

A plataforma só aceita pedidos de `https://semana-zero.cppem.com.br`. **Outra página só funciona depois que o fornecedor liberar o domínio dela.** Peça a liberação primeiro e espere a confirmação. Não reaproveite o endereço da Semana Zero em outro site: a plataforma registraria a origem errada, e o acesso pode ser cortado para todos.

## Ligar em outra página

1. Peça ao fornecedor a liberação do domínio novo e pergunte se a chave é a mesma.
2. Copie `api/_plataforma.js` para a pasta `api/` do outro projeto da Vercel, com o `_` no nome.
3. Nele, troque `ORIGEM` pelo domínio liberado, troque `FIM_DO_EVENTO` (ou deixe `''` se não houver evento) e ajuste `CURSO_DO_CONCURSO` para as opções do formulário dessa página. Os cursos ativos estão em `CURSOS`.
4. Na Vercel, crie a variável `PLATAFORMA_API_KEY`, só em Production e marcada como Sensitive. A chave nunca vai para código, print ou conversa.
5. Na função que já recebe o cadastro:

```js
const { liberar, mensagem, registro } = require('./_plataforma');

const resultado = await liberar({ nome, email, telefone, concurso, ip: req.headers['x-real-ip'] });
// mensagem(resultado): frase pronta para a pessoa
// registro(resultado): texto para a equipe guardar junto do cadastro
```

6. Grave o cadastro sem depender desse resultado. `liberar` nunca lança erro e leva no máximo uns 8 segundos.
7. Antes de chamar, confira se o pedido veio da própria página, como em `outraOrigem` de `api/inscricao.js`.

## O que acontece em cada caso

| Resposta | A pessoa lê | A coluna "Plataforma" recebe |
|---|---|---|
| Conta criada | Sua plataforma está liberada até sexta, 8 de janeiro. | Liberado até 05/01/2027 · id ... |
| E-mail já cadastrado | Este e-mail já tem cadastro. Entre com a conta que você já usa. | Já tinha conta |
| Resposta perdida e, na segunda vez, e-mail já cadastrado | Já está cadastrado. A equipe vai conferir. | Conferir: ... |
| E-mail com `+` | Inscrição confirmada. Acesso depois, com outro e-mail. | Refazer: e-mail com +, pedir outro |
| Concurso sem curso, recusa, limite, demora ou queda | Inscrição confirmada. Acesso liberado depois. | Refazer: motivo |

**As duas datas são diferentes de propósito.** A pessoa lê o último dia do evento (`FIM_DO_EVENTO`, em `api/_plataforma.js`), porque o acesso será estendido até lá. Se o prazo real for depois do evento, ela lê o real. O Notion guarda sempre o prazo real devolvido pela plataforma: quem tem data antes de 08/01/2027 ainda precisa ser estendido pelo fornecedor. O site não estende nada.

Só há segunda tentativa quando a resposta se perde ou vem erro 5xx. Recusa clara não se repete.

## Incluir ou trocar um curso

Em `api/_plataforma.js`, cada concurso do formulário aponta para um curso:

| Concurso | Curso |
|---|---|
| PM (na tela, PMPE) | Polícia Militar de Pernambuco |
| PC (na tela, PCPE) | Polícia Civil PE |
| PRF | PRF Administrativo |
| PP | Polícia Penal PE |
| PF | Polícia Federal |

Para incluir um curso: ponha o nome e o ID em `CURSOS`, aponte o concurso para esse nome em `CURSO_DO_CONCURSO`, ajuste o teste do mapa e publique. Concurso com `null` não é liberado e fica como `Refazer: sem curso`.

## A coluna no Notion

O banco das inscrições tem a coluna **Plataforma**, tipo **Texto**. Em outra página, crie a mesma coluna. Sem ela tudo funciona, mas o resultado só fica no log da Vercel, que no plano atual some em 1 hora.

## Refazer as pendências

1. No Notion, filtre `Plataforma` contém `Refazer`. Inclua as vazias: são inscrições antigas ou interrompidas no meio.
2. Resolva a causa que está escrita na linha (chave, curso, e-mail com `+`).
3. Libere a pessoa pela plataforma (falta o fornecedor confirmar como se faz à mão) e troque o texto da coluna para `Liberado`.

Nas linhas `Conferir`, a conta já existe: confirme na plataforma ou com o fornecedor se os 7 dias foram aplicados.

Ainda não existe reenvio automático. Para ter, falta uma rotina que leia as linhas `Refazer`, chame `liberar` respeitando o limite e regrave a coluna.

## Limites

- A plataforma aceita cerca de 20 chamadas por minuto, e as recusadas também contam. Todas as inscrições do site parecem dividir esse limite. O que passar vira `Refazer`.
- O site libera no máximo 10 por minuto para o mesmo endereço de internet. A inscrição é gravada mesmo acima disso.
- `429` se resolve sozinho no minuto seguinte. `401` é chave errada, `403` é domínio não liberado e `404` é curso inativo.
