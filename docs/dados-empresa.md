# Dados legais do simulador de empresas

Levantamento da tarefa 1.1 de `add-company-simulator`, revisado pelo dono em 23/12/2026. Os
valores ficam em `src/pme/dados/diretos.json`, com a vigência e a fonte de cada um. O simulador
de empresas usa os mesmos dados do simulador PME. Mudar um valor exige versão nova dos dados e
uma linha no histórico.

## Lucro Presumido

| Item | Valor | Vigência | Fonte |
| --- | --- | --- | --- |
| Limite de receita para optar | R$ 78.000.000,00 por ano | desde 2026 | [Lei 9.718/1998, art. 13](https://www.planalto.gov.br/ccivil_03/leis/l9718compilada.htm) (redação da Lei 12.814/2013) |
| Acréscimo da presunção do IRPJ | 10% sobre a parte da receita acima do limite | 2026 | [LC 224/2025, art. 4º, § 4º, VII, e § 5º](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp224.htm) |
| Acréscimo da presunção do IRPJ | 20% | desde 2027 | [LC 239/2026, art. 4º](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp239.htm) |
| Acréscimo da presunção da CSLL | 10% | 01/04/2026 a 28/02/2027 | [LC 224/2025](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp224.htm) |
| Acréscimo da presunção da CSLL | 20% | desde 01/03/2027 | [LC 239/2026, art. 4º](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp239.htm) |
| Limite a partir do qual vale o acréscimo | R$ 5.000.000,00 por ano | desde 2026 | [LC 224/2025, art. 4º, § 5º](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp224.htm) |

O acréscimo é relativo: uma presunção de 32% com acréscimo de 20% vira 38,4% sobre a parte que
passa do limite.

## Lucro Real

| Item | Valor | Fonte |
| --- | --- | --- |
| IRPJ | 15% do lucro | [Lei 9.249/1995, art. 3º](https://www.planalto.gov.br/ccivil_03/leis/l9249.htm) |
| Adicional do IRPJ | 10% sobre o lucro acima de R$ 20.000,00 por mês (R$ 240.000,00 por ano) | [Lei 9.249/1995, art. 3º, § 1º](https://www.planalto.gov.br/ccivil_03/leis/l9249.htm) (redação da Lei 9.430/1996) |
| CSLL | 9% | [Lei 7.689/1988, art. 3º, III](https://www.planalto.gov.br/ccivil_03/leis/l7689.htm) |
| Compensação de prejuízos | Até 30% do lucro do ano | [Lei 9.065/1995, arts. 15 e 16](https://www.planalto.gov.br/ccivil_03/leis/l9065.htm) |

## Nos dois regimes

| Item | Valor | Fonte |
| --- | --- | --- |
| INSS da empresa | 20% da folha e do pró-labore | [Lei 8.212/1991, art. 22, I e III](https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm) |
| INSS do sócio | 11% do pró-labore, até o teto | [Lei 8.212/1991, art. 21 e art. 30, § 4º](https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm) |
| Teto do INSS | R$ 8.475,55 em 2026; nos anos seguintes repete o atual, com aviso | Portaria Interministerial MPS/MF nº 13/2026 |
| CBS e IBS | Do motor oficial, iguais nos dois regimes | Banco oficial da calculadora da Receita |
