# Comparativo antes e depois: como o cálculo funciona

O código está em `src/comparativo/`. Os dados legais ficam em `src/comparativo/dados/`, e o levantamento com as fontes em [`dados-comparativo.md`](dados-comparativo.md).

Página [`/comparativo`](https://calculanf.com.br/comparativo/). A pessoa responde algumas perguntas (no formulário ou uma por vez) e vê quanto paga de impostos sobre o consumo hoje e em 2033, ano a ano.

| Perguntas | Resultado |
| --- | --- |
| ![Perguntas do comparativo](imagens/comparativo-perguntas.jpg) | ![Conclusão, valores de hoje e de 2033 e gráfico ano a ano](imagens/comparativo-resultado.jpg) |

No Simples Nacional, o passo a passo mostra o anexo da tabela oficial e o fator R:

![Passo a passo do Simples com o anexo e o fator R](imagens/comparativo-simples.jpg)

## Peças

| Arquivo | O que faz |
| --- | --- |
| `dados.ts` | Tipos e validação dos dados legais. Cada valor tem vigência e fonte |
| `transicao.ts` | O que vale em cada ano de 2026 a 2033: PIS/Cofins, IPI, fração do ICMS/ISS, CBS e IBS. Também aplica as alíquotas de referência editadas |
| `legado.ts` | Impostos de hoje fora do Simples: PIS/Cofins pelo regime, ICMS com crédito das compras, IPI e ISS |
| `simples.ts` | DAS do Simples, a parte de impostos sobre o consumo, fator R e MEI |
| `passos.ts` | O passo a passo em linguagem simples, cada valor com a sua base legal e, na CBS e no IBS, a memória do motor oficial |
| `novo.ts` | CBS e IBS pelo motor oficial da Receita, que roda no navegador |
| `comparar.ts` | As duas leituras, ano a ano, e o crédito do cliente |
| `perguntas.ts` | As perguntas, as suposições do "Não sei" e a conversão das respostas |
| `texto.ts` | Frase de conclusão e resumo para compartilhar |

## Onde ficam as respostas

| Situação | O que acontece (`src/lib/endereco.ts`) |
| --- | --- |
| Enquanto a pessoa preenche | As respostas ficam no histórico da aba (`history.state`), nunca no endereço |
| Recarregar ou voltar | As respostas continuam; somem ao fechar a aba |
| Compartilhar | Só pelo botão "Copiar link", que põe as respostas depois do `#` |
| Abrir um link com respostas | A página preenche o formulário e limpa o endereço |

## As duas leituras

| Leitura | Pergunta que responde | Como calcula |
| --- | --- | --- |
| **Mesmo preço final** (principal) | "Cobrando o mesmo do cliente, quanto imposto eu pago?" | Procura o valor da operação que, somado à CBS e ao IBS cobrados por fora, dá o preço de hoje |
| **Mesmo valor líquido** | "Para continuar ficando com o mesmo, quanto preciso cobrar?" | Procura o preço que deixa para a empresa o mesmo valor de hoje, depois de todos os impostos |

Nas duas, a busca usa o método da secante: até 8 passos, com tolerância de um centavo. Se não convergir, o cálculo para com erro em vez de mostrar um número errado.

## Hoje (2026)

| Regime | Impostos de hoje |
| --- | --- |
| Lucro Presumido | PIS 0,65% + Cofins 3% sobre a receita, sem crédito; ICMS com crédito das compras; IPI se informado; ISS |
| Lucro Real | PIS 1,65% + Cofins 7,6%, com crédito das compras; ICMS, IPI e ISS como no Presumido |
| Simples Nacional | A parte do DAS que corresponde a PIS, Cofins, ICMS, IPI e ISS (a partir de 2027, CBS e IBS) |

Em 2026, a CBS de 0,9% e o IBS de 0,1% são um teste: o resultado mostra os valores, mas eles não somam ao imposto, porque são compensados com PIS/Cofins (LC 214, art. 348). O teste não vale para o Simples.

## Simples Nacional

Regras decididas pelo dono em 23/12/2026.

| Ponto | Como o comparativo faz |
| --- | --- |
| Anexo | O visitante escolhe o tipo de receita da tabela oficial da Receita (`ATIVIDADE_SIMPLES_NACIONAL`). O anexo vem dela, e vale também para 2026 |
| Fator R | Nos serviços sujeitos ao fator R, pergunta a folha do mês com pró-labore. Folha de 12 meses ÷ faturamento de 12 meses: a partir de 28%, Anexo III; abaixo, Anexo V, com quanto falta de folha. Sem a folha, usa o Anexo V e avisa |
| Anexo IV | O INSS da empresa (CPP) é pago fora do DAS: 20% da folha, mostrado à parte. Não é imposto sobre o consumo e não muda com a reforma |
| Menos de 12 meses | O faturamento de 12 meses é o do mês vezes 12 (média dos meses × 12, LC 123/2006, art. 18, § 2º) |
| Sublimite (R$ 3,6 milhões) | Só informativo: acima dele o ICMS e o ISS saem do DAS e não são calculados. O resultado avisa que os impostos de hoje aparecem menores |
| MEI | O limite do primeiro ano não é proporcional |

## Crédito do cliente empresa

| Cliente | Crédito hoje | Crédito na reforma |
| --- | --- | --- |
| Lucro Real | PIS 1,65% + Cofins 7,6% sobre o preço, mais o ICMS das mercadorias | CBS e IBS destacados na nota |
| Lucro Presumido ("Não sei" também cai aqui) | ICMS das mercadorias | CBS e IBS destacados na nota |
| Simples Nacional | Nenhum | Nenhum, quando paga CBS e IBS dentro do DAS |

O crédito de ICMS supõe que o cliente compra para revender ou produzir. O resultado avisa isso.

## Valores que a lei ainda não fixou

Esta regra foi decidida pelo dono em 22/12/2026.

| Situação | O que o site faz |
| --- | --- |
| A CBS de 2028 em diante ainda não foi fixada | Repete a de 2027 (10,5%; em 2028, menos 0,1 ponto), com o aviso "pode mudar" |
| O IBS de 2029 em diante não tem valor | Usa 16% em 2033: o teto de 26,5% da LC 214 (art. 475) menos a CBS. De 2029 a 2032, aplica 10%, 20%, 30% e 40% desses 16%, a mesma proporção em que ICMS e ISS caem. Metade estadual, metade municipal |
| A alíquota de ICMS do estado nos próximos anos | Repete a de hoje, com o aviso |
| O ICMS de MT, que não tem valor nos dados | O visitante digita |
| Qualquer alíquota | Pode ser editada: ICMS, ISS, CBS e IBS |

## Exemplo resolvido

Serviço no Lucro Presumido em SP, R$ 10.000,00 por mês, ISS de 5%, cliente pessoa física.

| | Hoje (2026) |
| --- | --- |
| PIS | 0,65% × 10.000 = R$ 65,00 |
| Cofins | 3% × 10.000 = R$ 300,00 |
| ISS | 5% × 10.000 = R$ 500,00 |
| **Total** | **R$ 865,00**, e sobram R$ 9.135,00 para a empresa |

Em 2033 não há PIS, Cofins nem ISS. Para manter o preço de R$ 10.000,00 com CBS e IBS cobrados por fora, a operação vale cerca de 10.000 ÷ (1 + alíquota de CBS+IBS do serviço), e o imposto é a diferença. O motor oficial aplica a alíquota do serviço, incluindo as reduções de cada atividade. Os valores exatos estão nos testes de `comparar.test.ts`.
