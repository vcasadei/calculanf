# Dados legais do simulador PME: levantamento para revisão

Levantamento da change `add-small-business-simulator`, feito antes das tarefas. Todo valor tem a fonte primária, o artigo, o link e um trecho literal. **Nenhum desses valores entra no código antes da sua aprovação**, como no comparativo.

O que o comparativo já tem (transição, PIS/Cofins, ICMS, ISS, Simples e MEI) não se repete aqui: o simulador PME reaproveita `src/comparativo/dados/`.

| Assunto | Arquivo | Situação |
| --- | --- | --- |
| Lucro Presumido (IRPJ e CSLL), INSS, CPP no Simples, fator R, ISS fixo | [irpj-inss.md](dados-pme/irpj-inss.md) | Completo para 2026; valores de 2027 ainda não publicados |
| IRPF mensal, redução da Lei 15.270, dividendos, imposto mínimo anual | [irpf.md](dados-pme/irpf.md) | Completo para 2026; não há tabela de 2027 |
| Consulta de CNPJ (BrasilAPI), dígito verificador, MEI, CNAE e anexo | [cnpj-mei.md](dados-pme/cnpj-mei.md) | Completo; testado com chamadas reais |

## Achados que mudam o desenho

| Achado | Fonte |
| --- | --- |
| A redução do IRPF da Lei 15.270 usa o **rendimento bruto**, não a base depois das deduções. Até R$ 5.000 por mês o imposto zera; de R$ 5.000,01 a R$ 7.350, redução = 978,62 − 0,133145 × rendimento | Lei 9.250, art. 3º-A |
| A retenção de 10% sobre lucros acima de R$ 50.000 por mês incide sobre **o valor todo**, não só sobre o excesso, e vale **também para o Simples** | Lei 9.250, art. 6º-A; P&R IRPF 2026 |
| O imposto mínimo anual (IRPFM) começa acima de R$ 600 mil de renda total no ano e chega a 10% em R$ 1,2 milhão, com um redutor pela carga da empresa | Lei 9.250, arts. 16-A e 16-B |
| Serviços com receita de até R$ 120 mil por ano presumem 16% para o IRPJ, e não 32%, exceto profissões regulamentadas, hospitalares e transporte | Lei 9.250, art. 40 |
| O acréscimo de presunção do Presumido (só acima de R$ 5 milhões por ano) passa de 10% para 20%: IRPJ a partir de 01/01/2027, CSLL a partir de 01/03/2027 | LC 239/2026, art. 15 |
| Teto do INSS de 2026: R$ 8.475,55. Salário mínimo: R$ 1.621,00 | Portaria Interministerial MPS/MF nº 13/2026; Decreto 12.797/2025 |
| No fator R, a folha inclui o pró-labore, o FGTS e a CPP paga. Não inclui aluguel nem distribuição de lucros | LC 123, art. 18, §§ 24 e 26 |
| O ISS fixo das sociedades de profissionais continua valendo até o fim do ISS, em 2033 | DL 406, art. 9º; LC 214, art. 543 |
| A BrasilAPI aceita chamada direta do navegador (CORS liberado) e já aceita o CNPJ alfanumérico | Teste real em 22/12/2026 |
| **Não existe tabela oficial de CNAE para anexo do Simples**: o anexo depende do tipo de receita. A consulta de CNPJ não consegue dizer o anexo | Resolução CGSN 140/2018; banco da calculadora oficial |

## Decisões para você

| # | Questão | Proposta |
| --- | --- | --- |
| D1 | **Lucro isento no Presumido sem contabilidade completa.** A Receita se contradiz: o P&R PJ desconta todos os tributos (IRPJ, CSLL, PIS, Cofins); o P&R IRPF 2026 desconta só o IRPJ | Usar o P&R PJ, que é o menor limite (mais conservador), com aviso de que com contabilidade completa o limite pode ser maior |
| D2 | **Lucro isento no Simples.** A Receita (P&R IRPF 2026, pergunta 183) desconta só a parcela de IRPJ do DAS | Seguir a Receita, com o exemplo oficial como teste |
| D3 | **Imposto mínimo anual (IRPFM).** O redutor pela carga da empresa não tem regra da Receita para Presumido e Simples | Não calcular o IRPFM. Quando a renda anual do sócio passar de R$ 600 mil, o resultado avisa que pode haver imposto mínimo e recomenda o contador |
| D4 | **Retenção de 10% sobre lucro acima de R$ 50 mil por mês** | Calcular em todas as opções e dizer que se compensa na declaração anual |
| D5 | **INSS de 11% do sócio no Simples.** Não achei regra específica, mas a contribuição do sócio é dele, não da empresa | Aplicar 11% até o teto em todas as opções, menos no MEI (que paga o INSS fixo) |
| D6 | **ISS fixo de 2029 a 2032.** A lei reduz as alíquotas do ISS em 10/20/30/40%, mas não fala do ISS fixo | Aplicar a mesma redução ao ISS fixo, com aviso |
| D7 | **Presunção de 16% para serviços de até R$ 120 mil por ano** | Aplicar quando a receita anual couber e a atividade não for das excluídas |
| D8 | **Faixa de receita coberta.** O Presumido vai até R$ 78 milhões, mas o simulador é para pequenas empresas | Cobrir até o limite do Simples (R$ 4,8 milhões por ano). Acima disso, o resultado manda para o simulador de empresas. O acréscimo da LC 224/239 só vale acima de R$ 5 milhões, então não entra aqui |
| D9 | **Valores de 2027 em diante** (salário mínimo, teto do INSS, tabela do IRPF) ainda não existem | Sua regra: repetir os de 2026 com o aviso "pode mudar", em campo editável |
| D10 | **Terceiros (Sistema S, salário-educação, Incra) e RAT** sobre a folha de empregados | Não calcular. Entram na lista do que não consideramos, e a folha informada é tratada como custo |

## Perguntas do design

| # | Questão | Proposta |
| --- | --- | --- |
| P1 | Ano do resultado principal | 2027: é o primeiro ano da CBS e do IBS de verdade e da opção pelo IBS/CBS fora do DAS. A visão ano a ano mostra 2026 a 2033 |
| P2 | Crédito de IBS/CBS nas compras (Simples por fora e Presumido, a partir de 2027) | Perguntar as compras do mês, com "Não sei" = zero, e contar o crédito |
| P3 | Outros custos da empresa, para saber o lucro que sobra para distribuir | Perguntar, com "Não sei" = zero e aviso de que o lucro pode estar superestimado |

Quando você aprovar ou corrigir, escrevo as tarefas e os valores viram `src/pme/dados/*.json`.

## Decisões do dono (22/12/2026)

Todas as propostas aceitas como estão: D1 a D10 e P1 a P3.
