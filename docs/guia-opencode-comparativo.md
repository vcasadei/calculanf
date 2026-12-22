# Guia de implementação do comparativo (para o agente de código)

Este guia serve para implementar a change `add-legacy-vs-new-comparison`. Leia antes de começar, nesta ordem:

1. `AGENTS.md`;
2. `openspec/changes/add-legacy-vs-new-comparison/design.md` (aprovado);
3. as quatro specs da change;
4. `tasks.md`.

Siga as tarefas na ordem dos grupos. Um grupo só começa quando o anterior tem PR com CI verde.

## Regras que não se negociam

| Regra | O que fazer |
| --- | --- |
| Nenhum número legal inventado | Todo valor de lei (alíquota, faixa, limite, data) precisa de link para a fonte primária: Planalto, Câmara, Senado, Receita, CGIBS ou o site da Fazenda estadual. Blog e site de contabilidade não valem. Se não achar a fonte, escreva `PENDENTE` na tabela e **pare o grupo 1**, avisando o dono |
| Testes não se ajustam para passar | Os valores esperados deste guia foram calculados à mão. Se o código der outro número, o erro está no código. Nunca troque o valor esperado de um teste sem a aprovação do dono |
| Sem ponto flutuante | Dinheiro e alíquota usam `bigdecimal.js`, via `src/engine/arredondamento.ts`: modo `HALF_EVEN`, 2 casas para valores. Nada de `Number(`, `parseFloat`, `*` ou `/` em `number` |
| Sem dependência nova | Use só o que `AGENTS.md` lista como aprovado. Gráfico em SVG feito à mão |
| Sem atribuição a IA | Nada de `Co-Authored-By` nem "Generated with" em commit, PR ou arquivo |
| Commits | Conventional Commits em inglês e `git add <arquivo>` pelo nome. Uma branch e um PR por grupo; merge só com o CI verde |
| Cobertura | Nunca use `c8 ignore`, `v8 ignore` ou `exclude` |
| Tarefa `[x]` | Só depois de rodar a verificação descrita na própria tarefa |

Comandos (Git Bash, sempre com `export PATH="/c/Program Files/nodejs:$PATH"`):

```bash
npm run typecheck && npm run lint && npm run build && npm run test:coverage
OPENSPEC_TELEMETRY=0 npx openspec validate add-legacy-vs-new-comparison
```

## Grupo 1: levantamento (só documentação, sem código)

Crie `docs/dados-comparativo.md` com uma tabela por assunto. Colunas: `Valor | Vigência (início–fim) | Norma e artigo | Link`.

| Assunto | O que procurar | Onde |
| --- | --- | --- |
| Transição 2026–2033 | Teste de 2026 (CBS 0,9%, IBS 0,1%); CBS −0,1 ponto em 2027–2028; IBS 0,05% + 0,05% em 2027–2028; ICMS/ISS a 90/80/70/60% de 2029 a 2032; extinção em 2033 | EC 132/2023 (ADCT arts. 125 a 133) e LC 214/2025, arts. 343 a 348, no texto compilado do Planalto |
| Alíquotas de referência 2027+ | CBS 2027: resolução do Senado (o TCU calculou 11,3%, processo TC-006.529/2026-7); IBS por ano | Senado (resolução), TCU, Nota Cetad/Coest nº 191/2026 |
| ICMS dos 27 estados | Alíquota interna geral (modal) vigente | Lei ou RICMS de cada estado, no site da Sefaz |
| PIS/Cofins | 0,65% e 3% (cumulativo); 1,65% e 7,6% (não cumulativo) | Lei 9.718/1998; Leis 10.637/2002 e 10.833/2003 |
| ISS | Mínimo 2%, máximo 5% | LC 116/2003, arts. 8º e 8º-A |
| Simples | Anexos I a V: faixas, alíquota nominal, parcela a deduzir, repartição (inclusive a de CBS/IBS de 2027 a 2032); limite de R$ 4,8 milhões | LC 123/2006 compilada (Planalto) |
| MEI | Valor fixo de INSS (% do salário mínimo), ICMS R$ 1 e ISS R$ 5 | LC 123/2006, art. 18-A |

Quando terminar, abra o PR e peça a revisão do dono (tarefa 1.6). Os grupos 2 em diante só começam depois da aprovação.

## Grupo 2: formato dos dados

Todo valor nos JSON de `src/comparativo/dados/` segue este formato:

```json
{ "valor": "0.0925", "inicio": "2015-01-01", "fim": null,
  "fonte": { "norma": "Lei 10.833/2003", "artigo": "art. 2º", "url": "https://www.planalto.gov.br/..." } }
```

- `valor` é sempre uma string, porque vira `BigDecimal`. Percentuais são guardados como fração (`"0.0925"`, não `"9.25"`).
- `fim: null` significa "sem fim conhecido".
- Cada arquivo começa com `{ "versao": "comparativo-2026.12.1", ... }`.
- O teste de hash usa `node:crypto` (sha256 do conteúdo). Se o hash mudou, a versão também tem que ter mudado. Guarde o par em `src/comparativo/dados/versoes.json`.

`dados.ts` exporta:

```ts
/** Value valid on `data` (YYYY-MM-DD), or null when none is. */
export function valorEm<T extends Vigente>(lista: readonly T[], data: string): T | null;
/** Throws with the field path when the parsed JSON does not have the expected shape. */
export function validarDados(bruto: unknown): DadosComparativo;
```

Erro de formato **lança exceção**. Não troque um valor inválido por um padrão.

## Grupos 3 a 5: casos de teste com valores esperados

Nos testes, use **dados de teste** escritos no próprio arquivo de teste, não os JSON reais. Assim o teste não muda quando a lei muda. Os dados reais têm testes próprios no grupo 2.

### Impostos de hoje (`legado.ts`)

| Caso | Entrada | Esperado |
| --- | --- | --- |
| Serviços, Lucro Presumido | R$ 10.000,00; ISS 5% | PIS 65,00; Cofins 300,00; ISS 500,00; **total 865,00** |
| Mercadorias, Lucro Real | R$ 10.000,00; compras R$ 4.000,00; ICMS de teste 18% | PIS 165,00 − 66,00 = **99,00**; Cofins 760,00 − 304,00 = **456,00**; ICMS 1.800,00 − 720,00 = **1.080,00**; total **1.635,00** |
| ISS "Não sei" | serviço, sem alíquota | usa 5% e devolve `suposicoes: ['iss-maximo-legal']` |
| ISS fora da faixa | 1,5% | calcula com 1,5% e devolve o aviso `iss-fora-da-faixa` |

O crédito de ICMS sobre compras vale para quem não está no Simples, porque o ICMS é não cumulativo. O de PIS/Cofins vale só no Lucro Real. Ambos usam a mesma alíquota da venda; a tela avisa que isso é uma aproximação.

### Simples (`simples.ts`)

| Caso | Entrada | Esperado |
| --- | --- | --- |
| Anexo III, faixa 2 (11,20%, dedução 9.360,00) | RBT12 240.000,00; mês 20.000,00 | alíquota efetiva (240.000 × 0,112 − 9.360) ÷ 240.000 = **7,30%**; DAS **1.460,00** |
| Fator R = 28% | folha de 12 meses 67.200,00; RBT12 240.000,00 | **Anexo III** |
| Fator R = 20% | folha de 12 meses 48.000,00; RBT12 240.000,00 | **Anexo V**; falta de pró-labore para chegar a 28% = 19.200,00 por ano = **1.600,00 por mês** |
| Início de atividade | 3 meses anteriores: 10.000, 20.000, 30.000 | RBT12 = média × 12 = **240.000,00** (LC 123, art. 18, § 2º) |
| Acima do limite | RBT12 4.800.000,01 | `{ elegivel: false }`, sem DAS |

## Grupo 6: chamar o motor (`novo.ts`)

- Use `createEngine(...).calcularRegimeGeral(entrada)`. Para montar a entrada, copie o formato de `tests/parity/fixtures/calculo/aliquotas_nominais_2027.json`.
- Data: `AAAA-07-01T12:00:00-03:00`.
- A partir de 2027, preencha `aliquotasNominais` com as alíquotas do ano. Antes disso o motor **recusa** esse campo.
- **Não calcule a base da CBS/IBS por conta própria.** Durante a transição, informe os impostos antigos do item em `gComponentesBC` (`vProd`, `vICMS`, `vISSQN`, `vPIS`, `vCOFINS`). O motor aplica as regras oficiais de exclusão. Veja o formato em `tests/parity/fixtures/componentes/nfce_2026.json`.
- Leia CBS, IBS e a `memoriaCalculo` da resposta. Se `status !== 200`, lance um erro com o `detail` do corpo; não engula o erro.
- Os testes com o banco real usam o mesmo padrão de pular dos testes do motor (`CALCULANF_DB`).

## Grupo 7: as duas leituras (`comparar.ts`)

`comparar.ts` recebe a função que calcula o sistema novo como parâmetro. Assim os testes usam uma função falsa de alíquota fixa (por exemplo 26,5%) e não dependem do banco.

| Leitura | Como calcular | Exemplo (alíquota falsa 26,5%, 2033, caso "Serviços, Lucro Presumido" acima) |
| --- | --- | --- |
| Mesmo preço final *P* | Ache a base *B* com *B* + imposto(*B*) = *P*: 1ª chamada com *P* dá a alíquota efetiva *t*; *B* = *P* ÷ (1 + *t*), arredondado a 2 casas; 2ª chamada com *B*. Se a soma der *P* ± 0,01, ajuste *B* em 0,01 e chame de novo (no máximo 2 ajustes) | *P* = 10.000,00 → *B* = **7.905,14**; imposto **2.094,86**; soma 10.000,00. Hoje a empresa fica com 9.135,00; em 2033, com **7.905,14** |
| Mesmo valor líquido *L* | *L* = o que a empresa fica hoje; preço novo = *L* + imposto(*L*) | *L* = 9.135,00 → imposto 2.420,775 → `HALF_EVEN` → **2.420,78**; preço **11.555,78** |

Crédito do cliente empresa:

| Cliente | Hoje (caso acima, R$ 10.000,00) | 2033 |
| --- | --- | --- |
| Lucro Real | PIS/Cofins 9,25% = 925,00 → custo **9.075,00** | CBS+IBS cobrados = 2.094,86 → custo **7.905,14** |
| Lucro Presumido ou "Não sei" | 0 → custo **10.000,00** (com a suposição marcada) | igual ao Lucro Real |

ISS nunca dá crédito. ICMS dá crédito só para mercadoria comprada para revenda ou industrialização.

## Grupos 8 a 11: pontos de atenção

- **8:** o banco vai para `dist/dados/<versão>/`. Teste a URL no site publicado com `curl -I` e veja o 200. Não versione o `.db` no git.
- **9:** a aparência segue `docs/brand/guia.md` e os tokens de `src/styles/tokens.css`: chanfro, fita, post-it, ficha. Nada de `border-radius` em cartões. Confira os dois temas.
- **10:** o aviso "conteúdo educativo" vem **antes** do resultado. O gráfico tem `role="img"` e `aria-label` com o resumo, e a tabela vem logo depois.
- **11:** o link compartilhado usa o fragmento (`#`), nunca query string.

## Quando parar e perguntar ao dono

- Qualquer valor legal sem fonte primária.
- Qualquer diferença entre um número deste guia e o resultado do código, depois de conferir o código.
- Qualquer decisão que não esteja no design, nas specs ou neste guia.

Para perguntar, escreva a dúvida em `docs/proximos-passos.md`, na seção "Perguntas para o dono", e pare.
