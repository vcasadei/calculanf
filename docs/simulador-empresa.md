# Simulador de empresas

Página `/simulador-empresa`. Compara o Lucro Presumido e o Lucro Real num ano escolhido, com a visão de 2026 a 2033. Os valores são anuais.

| Parte | Arquivo | O que faz |
| --- | --- | --- |
| Lucro Real | `src/pme/diretos.ts` (`calcularReal`) | IRPJ de 15% sobre o lucro informado, adicional de 10% acima de R$ 240.000,00 por ano, CSLL de 9%, compensação de prejuízos anteriores até 30% do lucro |
| Acréscimo do Presumido | `src/pme/diretos.ts` (`calcularPresumido`) | Acima de R$ 5 milhões por ano, a presunção sobe 10% (2026) e 20% (a partir de 2027) sobre a parte que passa do limite (LC 224/2025 e LC 239/2026) |
| Créditos por fornecedor | `src/empresa/simular.ts` | Regime normal e Simples por fora: crédito cheio. Simples dentro do DAS: só a parte da CBS e do IBS no DAS, na primeira faixa do anexo. Sem crédito: zero |
| Equilíbrio | `src/empresa/simular.ts` (`margemDeEquilibrio`) | Sem o lucro, procura a margem em que os dois regimes custam o mesmo (passos de 0,01%) |
| Perguntas | `src/empresa/perguntas.ts` | Valores por ano; textos de ajuda iguais aos do simulador PME onde o assunto é o mesmo |
| Textos | `src/empresa/texto.ts` | Frase do resultado, de onde vem a diferença, o que não consideramos, resumo para compartilhar |
| Tela | `src/components/empresa/` | Ilha com o motor num Web Worker, como no PME |

## Suposições

| Quando | O que o simulador faz |
| --- | --- |
| Não sabe dividir as compras por fornecedor | Todas do regime normal (o maior crédito), e mostra ao lado o resultado se nenhuma desse crédito |
| Não sabe o lucro | Mostra a margem de equilíbrio |
| Não informa o anexo do fornecedor do Simples | Anexo I para mercadorias e III para serviços, na primeira faixa |
| ISS "Não sei" | 5%, o máximo da lei |

## Pontos pendentes de decisão

Estão em `openspec/changes/add-company-simulator/design.md`, seção "Open Questions" (Q1 a Q8).
