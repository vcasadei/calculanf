# Dados legais do comparativo: levantamento para revisão

Este é o grupo 1 da change `add-legacy-vs-new-comparison` (issue #46). Todo valor foi lido em fonte primária (Planalto, Câmara, Senado, Receita, sites oficiais dos estados), com artigo e link. **Nenhum desses valores entra no código antes da sua aprovação** (tarefa 1.6).

| Assunto | Arquivo | Situação |
| --- | --- | --- |
| Transição 2026–2033 e alíquotas de referência | [transicao.md](dados-comparativo/transicao.md) | Completo até 2027; 2028+ sem valor oficial (ver D1) |
| ICMS dos 27 estados | [icms.md](dados-comparativo/icms.md) | 26 confirmados; MT pendente (ver D3) |
| PIS/Cofins, ISS, Lucro Presumido, prejuízo fiscal | [pis-cofins-iss.md](dados-comparativo/pis-cofins-iss.md) | Completo; LC 239/2026 é novidade (ver D5) |
| Simples Nacional e MEI, 2026 a 2033 | [simples.md](dados-comparativo/simples.md) | Completo; todas as partilhas somam 100% |

## Achados que mudam números

| Achado | Fonte |
| --- | --- |
| CBS de referência 2027 = **10,5%**, cobrada a **10,4%** em 2027–2028 (menos 0,1 ponto). O TCU tinha calculado 11,3%, mas a resolução prevalece | Resolução do Senado nº 61/2026; LC 214, art. 347 |
| IBS em 2027–2028 = 0,05% estadual + 0,05% municipal | ADCT, art. 127; LC 214, art. 344 |
| ICMS e ISS de 2029 a 2032 são 90/80/70/60% das alíquotas **vigentes em 31/12/2028** | ADCT, art. 128 |
| O Imposto Seletivo começa em 02/02/2027, com alíquotas por medida provisória | MP 1.399/2026 |
| As alíquotas de teste de 2026 **não se aplicam ao Simples** | LC 214, art. 348, III, "c" |
| O salário mínimo de 2026 é R$ 1.621,00, então o INSS do MEI é R$ 81,05 | Decreto 12.797/2025 |
| A LC 227/2026 reescreveu a partilha dos Anexos III e IV de 2027 a 2032. A 6ª faixa de todos os anexos fica 0,1 ponto menor em 2027–2028 | LC 123, com a redação da LC 214 e da LC 227 |
| O limite do MEI passa a R$ 110 mil em 2027 e R$ 140 mil em 2028 | LC 238/2026 |
| O Lucro Presumido tem acréscimo de presunção sobre a receita acima de R$ 5 milhões por ano: 10% pela LC 224/2025, elevado a 20% pela LC 239/2026 | LC 224/2025, art. 4º; LC 239/2026, art. 4º |
| O PIS cumulativo de 0,65% está na Lei 9.715/1998, art. 8º, I. A citação estava errada na spec | Planalto |

## Decisões para você

| # | Questão | Proposta |
| --- | --- | --- |
| D1 | **Não existe valor oficial da CBS para 2028–2033, nem do IBS para 2029–2033.** O Senado só fixa a alíquota no ano anterior | Repetir a CBS de 2027 (10,5%) nos anos seguintes, como você decidiu na P3, com o aviso "repetida até o Senado fixar". Para o IBS, usar a estimativa oficial mais recente que tiver número por ano. Se não houver nenhuma, o resultado de 2029 em diante mostra a alíquota como **sua suposição editável**, com valor inicial vazio, e o gráfico só sai depois que você preencher |
| D2 | O ICMS e o ISS de 2029 a 2032 incidem sobre as alíquotas de 31/12/2028 | Usar a alíquota vigente hoje, repetida até 2028 (P3) |
| D3 | O ICMS de MT não foi confirmado: o site oficial bloqueia leitura automática | Você confere no navegador a Lei 7.098/1998, art. 14, I (indícios: 17%). Até lá, MT pede a alíquota ao visitante |
| D4 | Adicional de fundo de pobreza (FCP) geral só existe no RJ (+2%), em AL (+1%) e em SE (+1%) | Somar o FCP geral nesses três estados, com a fonte. Os FCP que valem só para listas de produtos ficam fora e entram na lista do que não consideramos |
| D5 | O acréscimo de presunção do Lucro Presumido só pesa acima de R$ 5 milhões por ano | O comparativo não usa IRPJ/CSLL. O acréscimo entra só no simulador PME (change 7) |
| D6 | O teto de ISS na 5ª faixa dos Anexos III e IV e o deslocamento de um mês no RBT12 a partir de 2027 | Implementar os dois como a lei manda (já transcritos em `simples.md`) |

Quando você aprovar, ou corrigir, essas propostas, os valores viram os arquivos `src/comparativo/dados/*.json` (grupo 2).

## Decisões do dono (22/12/2026)

Regra geral, que vale também para os outros simuladores:

| Situação | O que o site faz |
| --- | --- |
| A lei ainda não fixou o valor de um ano futuro | Repete o valor atual e avisa: "este valor pode mudar; usamos o atual como referência" |
| Não temos o valor (por exemplo, o ICMS de MT) | O visitante informa o valor num campo |
| Qualquer alíquota usada | Aparece num campo editável, já preenchido com o valor da lei, para o visitante alterar se quiser |

| # | Decisão |
| --- | --- |
| D1 | A CBS de 2028 a 2033 repete a de 2027 (10,5%), com o aviso. O IBS de 2029 a 2033 segue a mesma regra (ver a pergunta em aberto abaixo) |
| D2 | O ICMS e o ISS de 2029 a 2032 incidem sobre a alíquota de hoje, repetida até 2028, com o aviso |
| D3 | O ICMS de MT fica sem valor: o visitante informa |
| D4 | O ICMS de cada estado vem preenchido, já com o adicional geral de fundo de pobreza do RJ, de AL e de SE, num campo editável |
| D5 | O acréscimo de presunção do Lucro Presumido fica fora do comparativo e entra no simulador PME |
| D6 | O teto de ISS da 5ª faixa e o deslocamento do RBT12 a partir de 2027 seguem a lei |

## Como atualizar os dados

Os valores aprovados estão em `src/comparativo/dados/*.json`.

| Passo | O que fazer |
| --- | --- |
| 1 | Conferir o valor novo na norma (site oficial) e registrar aqui, com artigo e link |
| 2 | Alterar o JSON: valor em texto, `inicio`, `fim` e `fonte`. Valor de lei que ainda vai mudar vira `tipo: "referencia"` |
| 3 | Rodar os testes: `dados.test.ts` falha e mostra o hash novo |
| 4 | Criar a versão nova em `versao.json` (por exemplo `comparativo-2027.01.1`) com o hash, e escrever uma linha no `CHANGELOG.md` da pasta |
| 5 | Abrir PR para o dono aprovar. A versão aparece no rodapé de todo resultado |
