# Simulador de empresas

Página [`/simulador-empresa`](https://calculanf.com.br/simulador-empresa/). Compara o Lucro
Presumido e o Lucro Real num ano escolhido, com a visão de 2026 a 2033. Os valores são anuais.
Os dados legais e as fontes estão em [dados-empresa.md](dados-empresa.md).

![Lucro Presumido e Lucro Real lado a lado, com o mais barato marcado](imagens/simulador-empresa.jpg)

## Como usar

| Passo | O que a pessoa faz |
| --- | --- |
| 1 | Responde o que vende, a receita do ano, o estado e o regime atual |
| 2 | Informa o lucro do ano, ou "Não sei" para ver a margem de equilíbrio |
| 3 | Informa pró-labore, folha e compras, e divide as compras por tipo de fornecedor, se souber |
| 4 | Lê qual regime custa menos, de onde vem a diferença e o ano a ano. Pode copiar, imprimir ou compartilhar o link |

Os dois regimes pagam a mesma CBS e o mesmo IBS, com o mesmo crédito das compras, e o mesmo INSS.
A diferença vem só do IRPJ e da CSLL. A tela marca "igual nos dois" nessas linhas.

## Peças

| Parte | Arquivo | O que faz |
| --- | --- | --- |
| Lucro Real | `src/pme/diretos.ts` (`calcularReal`) | IRPJ de 15% sobre o lucro informado, adicional de 10% acima de R$ 240.000,00 por ano, CSLL de 9%, compensação de prejuízos anteriores até 30% do lucro |
| Acréscimo do Presumido | `src/pme/diretos.ts` (`calcularPresumido`) | Acima de R$ 5 milhões por ano, a presunção sobe 10% (2026) e 20% (a partir de 2027) sobre a parte que passa do limite (LC 224/2025 e LC 239/2026) |
| Créditos por fornecedor | `src/empresa/simular.ts` | Regime normal e Simples por fora: crédito cheio. Simples dentro do DAS: só a parte da CBS e do IBS no DAS, na primeira faixa do anexo. Sem crédito: zero |
| Equilíbrio | `src/empresa/simular.ts` (`margemDeEquilibrio`) | Sem o lucro, procura a margem em que os dois regimes custam o mesmo (passos de 0,01%) |
| Perguntas | `src/empresa/perguntas.ts` | Valores por ano; textos de ajuda iguais aos do simulador PME onde o assunto é o mesmo |
| Textos | `src/empresa/texto.ts` | Frase do resultado, de onde vem a diferença, o que não consideramos, resumo para compartilhar |
| Tela | `src/components/empresa/` | Ilha com o motor num Web Worker, como no PME |

## Onde ficam as respostas

| Situação | O que acontece (`src/lib/endereco.ts`) |
| --- | --- |
| Enquanto a pessoa preenche | As respostas ficam no histórico da aba (`history.state`), nunca no endereço |
| Recarregar ou voltar | As respostas continuam; somem ao fechar a aba |
| Compartilhar | Só pelo botão "Copiar link", que põe as respostas depois do `#` |
| Abrir um link com respostas | A página preenche o formulário e limpa o endereço |

## Margem de equilíbrio

Quando a pessoa não sabe o lucro, o simulador procura a margem (lucro ÷ receita) em que os dois
regimes custam o mesmo, em passos de 0,01%. Abaixo dela, o Lucro Real fica mais barato; acima, o
Lucro Presumido. Um teste confere isso em cinco empresas e anos: 0,02% abaixo da margem o Real
custa menos, e 0,02% acima o Presumido custa menos.

## Suposições

| Quando | O que o simulador faz |
| --- | --- |
| Não sabe dividir as compras por fornecedor | Todas do regime normal (o maior crédito), e mostra ao lado o resultado se nenhuma desse crédito |
| Não sabe o lucro | Mostra a margem de equilíbrio |
| Não informa o anexo do fornecedor do Simples | Anexo I para mercadorias e III para serviços, na primeira faixa |
| ISS "Não sei" | 5%, o máximo da lei |
| Receita acima de R$ 78 milhões | O Lucro Presumido não aparece: só o Real é permitido |

## Decisões

As perguntas abertas do design (Q1 a Q8) estão em
`openspec/changes/add-company-simulator/design.md`, com as recomendações adotadas. O dono revisou
o simulador e o levantamento dos dados em 23/12/2026.
