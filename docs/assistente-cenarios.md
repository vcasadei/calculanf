# Cenários da Continha

<!-- Gerado por `node scripts/cenarios-doc.ts` a partir de `e2e/cenarios-continha.ts`. Não edite à mão. -->

Frases de exemplo e o que a Continha faz com cada uma: o recibo "Entendi", as perguntas que ela faz antes de preencher e o simulador que abre. Cada cenário é também um teste de ponta a ponta (`e2e/cenarios-continha.spec.ts`), que digita a frase, confere o recibo, confirma e confere o formulário. As imagens vêm do mesmo teste (`CAPTURAR=1`).

Regras gerais em [assistente.md](assistente.md). Os valores de cada linha do recibo podem ser corrigidos ou tirados antes de preencher, e o resultado é sempre do simulador, com a fonte de cada conta.

| Nº | Frase | Vai para |
| --- | --- | --- |
| [01](#01) | Sou PJ numa consultoria de desenvolvimento de software, gero 20 mil de nota por mês. Qual o melhor pró-labore para pagar menos imposto e levar mais para casa? | Simulador PME (pequena empresa e MEI) |
| [02](#02) | Sou programador, faturo 15k por mês, moro em Floripa | Simulador PME (pequena empresa e MEI) |
| [03](#03) | Sou médica, atendo em consultório em Belo Horizonte e faturo 40 mil por mês pelo Simples | Simulador PME (pequena empresa e MEI) |
| [04](#04) | Sou advogado, o escritório fatura 600 mil por ano | Simulador PME (pequena empresa e MEI) |
| [05](#05) | Sou contador, tiro 8 mil de pró-labore e a empresa fatura 30 mil por mês | Simulador PME (pequena empresa e MEI) |
| [06](#06) | Sou MEI, vendo bolos e faturo uns 6 mil por mês | Simulador PME (pequena empresa e MEI) |
| [07](#07) | Quero abrir um MEI de manutenção de computadores, vou faturar 5 mil por mês | Simulador PME (pequena empresa e MEI) |
| [08](#08) | Loja de roupas em Curitiba, vendo 80 mil por mês, compro 45 mil de mercadoria e pago 12 mil de salários | Simulador PME (pequena empresa e MEI) |
| [09](#09) | Sou designer freelancer, faturo vinte mil por mês e só atendo empresas | Simulador PME (pequena empresa e MEI) |
| [10](#10) | Dentista no Lucro Presumido com faturamento de 1,2 milhão por ano | Simulador PME (pequena empresa e MEI) |
| [11](#11) | Vendo 300 mil por mês, é melhor ser Lucro Presumido ou Real? | Simulador de empresas (Lucro Presumido ou Real) |
| [12](#12) | Fábrica de móveis, fatura 12 milhões por ano, lucro de 1,5 milhão e compras de 6 milhões | Simulador de empresas (Lucro Presumido ou Real) |
| [13](#13) | Empresa de software com faturamento de 8 milhões por ano e margem de 30% | Simulador de empresas (Lucro Presumido ou Real) |
| [14](#14) | Distribuidora em Goiânia no Presumido, faturamento anual de R$ 20.000.000 e folha de 1,8 milhão | Simulador de empresas (Lucro Presumido ou Real) |
| [15](#15) | Temos prejuízo de 500 mil do ano passado e faturamos 6 milhões no ano, vale migrar para o Real? | Simulador de empresas (Lucro Presumido ou Real) |
| [16](#16) | Construtora em Recife que fatura 90 milhões por ano | Simulador de empresas (Lucro Presumido ou Real) |
| [17](#17) | Sou PJ de TI e faturo 6 milhões por ano, como pago menos? | Simulador de empresas (Lucro Presumido ou Real) |
| [18](#18) | Tenho uma loja de materiais de construção no Simples em Salvador, vendo 120 mil por mês. Quanto vou pagar depois da reforma? | Comparativo (hoje e depois da reforma) |
| [19](#19) | Vendo peças de carro, 50 mil por mês, como fica hoje e em 2033? | Comparativo (hoje e depois da reforma) |
| [20](#20) | Quanto de imposto tem num notebook de 5 mil reais? | Calculadora de itens da nota |
| [21](#21) | Faturo 20 mil por mês, uns 500 mil por ano | Simulador PME (pequena empresa e MEI) |
| [22](#22) | Crio cavalos de raça e faturo 40 mil por mês | Simulador PME (pequena empresa e MEI) |
| [23](#23) | Tenho um negócio e quero pagar menos | "Não entendi" e a triagem |
| [24](#24) | Na verdade faturo 25 mil | Simulador PME (pequena empresa e MEI) |

## 01

> Sou PJ numa consultoria de desenvolvimento de software, gero 20 mil de nota por mês. Qual o melhor pró-labore para pagar menos imposto e levar mais para casa?

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador PME (pequena empresa e MEI) |
| Depois | O simulador PME abre uma pergunta por vez, na primeira que falta; com tudo respondido, mostra o pró-labore que custa menos. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que melhor descreve você? | PJ de tecnologia (desenvolvimento, consultoria de TI, design) |
| Quanto você fatura por mês? | R$ 20.000,00 |

![Cenário 01: o que a Continha mostra e o que ela preenche](imagens/cenarios/01.jpg)

## 02

> Sou programador, faturo 15k por mês, moro em Floripa

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador PME (pequena empresa e MEI) |
| Depois | O simulador PME com o estado e o município já escolhidos; segue pelas perguntas que faltam. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que melhor descreve você? | PJ de tecnologia (desenvolvimento, consultoria de TI, design) |
| Quanto você fatura por mês? | R$ 15.000,00 |
| Em que estado fica a empresa? | Santa Catarina |
| Em que município? | Florianópolis |

![Cenário 02: o que a Continha mostra e o que ela preenche](imagens/cenarios/02.jpg)

## 03

> Sou médica, atendo em consultório em Belo Horizonte e faturo 40 mil por mês pelo Simples

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador PME (pequena empresa e MEI) |
| Depois | O simulador PME com o Simples como regime atual; segue pelo pró-labore e pelos gastos. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que melhor descreve você? | Médico, dentista ou outro profissional de saúde |
| Quanto você fatura por mês? | R$ 40.000,00 |
| Em que estado fica a empresa? | Minas Gerais |
| Em que município? | Belo Horizonte |
| Como sua empresa paga impostos hoje? | Simples Nacional |

![Cenário 03: o que a Continha mostra e o que ela preenche](imagens/cenarios/03.jpg)

## 04

> Sou advogado, o escritório fatura 600 mil por ano

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador PME (pequena empresa e MEI) |
| Depois | O faturamento por mês vem de 600 mil ÷ 12, com a conta no recibo; o simulador PME segue pelas perguntas que faltam. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que melhor descreve você? | Advogado, contador, engenheiro ou outra profissão regulamentada |
| Qual é a sua profissão? | Advocacia |
| Quanto você fatura por mês? | R$ 50.000,00 |
| Quanto faturou nos últimos 12 meses? | R$ 600.000,00 |

![Cenário 04: o que a Continha mostra e o que ela preenche](imagens/cenarios/04.jpg)

## 05

> Sou contador, tiro 8 mil de pró-labore e a empresa fatura 30 mil por mês

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador PME (pequena empresa e MEI) |
| Depois | O simulador PME com o pró-labore atual; o resultado compara com o pró-labore que custa menos. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que melhor descreve você? | Advogado, contador, engenheiro ou outra profissão regulamentada |
| Qual é a sua profissão? | Contabilidade |
| Quanto você fatura por mês? | R$ 30.000,00 |
| Quanto você tira de pró-labore por mês? | R$ 8.000,00 |

![Cenário 05: o que a Continha mostra e o que ela preenche](imagens/cenarios/05.jpg)

## 06

> Sou MEI, vendo bolos e faturo uns 6 mil por mês

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador PME (pequena empresa e MEI) |
| Depois | O simulador PME no caminho do MEI, com o faturamento e a atividade. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que melhor descreve você? | MEI, ou quem quer abrir um |
| Você vende mercadorias ou presta serviços? | Vendo mercadorias |
| Quanto você fatura por mês? | R$ 6.000,00 |
| Como sua empresa paga impostos hoje? | MEI |

![Cenário 06: o que a Continha mostra e o que ela preenche](imagens/cenarios/06.jpg)

## 07

> Quero abrir um MEI de manutenção de computadores, vou faturar 5 mil por mês

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador PME (pequena empresa e MEI) |
| Depois | O simulador PME no caminho do MEI, para quem vai abrir a empresa. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que melhor descreve você? | MEI, ou quem quer abrir um |
| Você vende mercadorias ou presta serviços? | Presto serviços |
| Quanto você fatura por mês? | R$ 5.000,00 |
| Como sua empresa paga impostos hoje? | MEI |

![Cenário 07: o que a Continha mostra e o que ela preenche](imagens/cenarios/07.jpg)

## 08

> Loja de roupas em Curitiba, vendo 80 mil por mês, compro 45 mil de mercadoria e pago 12 mil de salários

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador PME (pequena empresa e MEI) |
| Depois | O simulador PME com faturamento, salários e compras; cada valor tem a sua origem no recibo. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que melhor descreve você? | Comércio (loja, revenda, e-commerce) |
| Quanto você fatura por mês? | R$ 80.000,00 |
| Em que estado fica a empresa? | Paraná |
| Em que município? | Curitiba |
| Quanto a empresa paga de salários a empregados por mês? | R$ 12.000,00 |
| Quanto desses gastos são compras de empresas que emitem nota (mercadorias, insumos, serviços)? | R$ 45.000,00 |

![Cenário 08: o que a Continha mostra e o que ela preenche](imagens/cenarios/08.jpg)

## 09

> Sou designer freelancer, faturo vinte mil por mês e só atendo empresas

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador PME (pequena empresa e MEI) |
| Depois | "Vinte mil" escrito por extenso vira R$ 20.000,00; os clientes empresa já vêm marcados. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que melhor descreve você? | PJ de tecnologia (desenvolvimento, consultoria de TI, design) |
| Quanto você fatura por mês? | R$ 20.000,00 |
| Quanto do seu faturamento vem de empresas? | Quase tudo de empresas |

![Cenário 09: o que a Continha mostra e o que ela preenche](imagens/cenarios/09.jpg)

## 10

> Dentista no Lucro Presumido com faturamento de 1,2 milhão por ano

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador PME (pequena empresa e MEI) |
| Depois | O simulador PME, com o Lucro Presumido como regime atual; por mês, 1,2 milhão ÷ 12. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que melhor descreve você? | Médico, dentista ou outro profissional de saúde |
| Quanto você fatura por mês? | R$ 100.000,00 |
| Quanto faturou nos últimos 12 meses? | R$ 1.200.000,00 |
| Como sua empresa paga impostos hoje? | Lucro Presumido |

![Cenário 10: o que a Continha mostra e o que ela preenche](imagens/cenarios/10.jpg)

## 11

> Vendo 300 mil por mês, é melhor ser Lucro Presumido ou Real?

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador de empresas (Lucro Presumido ou Real) |
| Depois | O faturamento por ano vem de 300 mil × 12; o simulador de empresas pergunta primeiro o que a empresa vende. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| Quanto a empresa fatura por ano? | R$ 3.600.000,00 |

![Cenário 11: o que a Continha mostra e o que ela preenche](imagens/cenarios/11.jpg)

## 12

> Fábrica de móveis, fatura 12 milhões por ano, lucro de 1,5 milhão e compras de 6 milhões

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador de empresas (Lucro Presumido ou Real) |
| Por quê | Acima de R$ 4.800.000,00 por ano a empresa não pode ficar no Simples: comparo o Lucro Presumido e o Lucro Real. |
| Depois | O único período da frase ("por ano") vale para o lucro e as compras. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que a empresa vende principalmente? | Venda de mercadorias em geral |
| Quanto a empresa fatura por ano? | R$ 12.000.000,00 |
| Qual é o lucro da empresa por ano, antes do IRPJ e da CSLL? | R$ 1.500.000,00 |
| Quanto a empresa compra por ano de mercadorias, insumos e serviços com nota? | R$ 6.000.000,00 |

![Cenário 12: o que a Continha mostra e o que ela preenche](imagens/cenarios/12.jpg)

## 13

> Empresa de software com faturamento de 8 milhões por ano e margem de 30%

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador de empresas (Lucro Presumido ou Real) |
| Por quê | Acima de R$ 4.800.000,00 por ano a empresa não pode ficar no Simples: comparo o Lucro Presumido e o Lucro Real. |
| Depois | O lucro vem de 30% de 8 milhões, com a conta no recibo. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que a empresa vende principalmente? | Serviços em geral |
| Quanto a empresa fatura por ano? | R$ 8.000.000,00 |
| Qual é o lucro da empresa por ano, antes do IRPJ e da CSLL? | R$ 2.400.000,00 |

![Cenário 13: o que a Continha mostra e o que ela preenche](imagens/cenarios/13.jpg)

## 14

> Distribuidora em Goiânia no Presumido, faturamento anual de R$ 20.000.000 e folha de 1,8 milhão

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador de empresas (Lucro Presumido ou Real) |
| Por quê | Acima de R$ 4.800.000,00 por ano a empresa não pode ficar no Simples: comparo o Lucro Presumido e o Lucro Real. |
| Depois | O simulador de empresas com o lugar, o regime atual e a folha. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que a empresa vende principalmente? | Venda de mercadorias em geral |
| Quanto a empresa fatura por ano? | R$ 20.000.000,00 |
| Em que estado fica a empresa? | Goiás |
| Em que município? | Goiânia |
| Como a empresa paga impostos hoje? | Lucro Presumido |
| Quanto a empresa paga de salários a empregados por ano? | R$ 1.800.000,00 |

![Cenário 14: o que a Continha mostra e o que ela preenche](imagens/cenarios/14.jpg)

## 15

> Temos prejuízo de 500 mil do ano passado e faturamos 6 milhões no ano, vale migrar para o Real?

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador de empresas (Lucro Presumido ou Real) |
| Por quê | Acima de R$ 4.800.000,00 por ano a empresa não pode ficar no Simples: comparo o Lucro Presumido e o Lucro Real. |
| Depois | O prejuízo de anos anteriores entra no Lucro Real; o simulador pergunta o que falta. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| Quanto a empresa fatura por ano? | R$ 6.000.000,00 |
| A empresa tem prejuízo de anos anteriores para compensar? | R$ 500.000,00 |

![Cenário 15: o que a Continha mostra e o que ela preenche](imagens/cenarios/15.jpg)

## 16

> Construtora em Recife que fatura 90 milhões por ano

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador de empresas (Lucro Presumido ou Real) |
| Por quê | Acima de R$ 4.800.000,00 por ano a empresa não pode ficar no Simples: comparo o Lucro Presumido e o Lucro Real. |
| Depois | A Continha não barra o valor: com o resto respondido, o próprio simulador avisa "Com esse faturamento, só o Lucro Real é permitido." |

| Pergunta do simulador | Preenchido |
| --- | --- |
| Quanto a empresa fatura por ano? | R$ 90.000.000,00 |
| Em que estado fica a empresa? | Pernambuco |
| Em que município? | Recife |

![Cenário 16: o que a Continha mostra e o que ela preenche](imagens/cenarios/16.jpg)

## 17

> Sou PJ de TI e faturo 6 milhões por ano, como pago menos?

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador de empresas (Lucro Presumido ou Real) |
| Por quê | Acima de R$ 4.800.000,00 por ano a empresa não pode ficar no Simples: comparo o Lucro Presumido e o Lucro Real. |
| Depois | Acima do limite do Simples (R$ 4,8 milhões por ano) a Continha vai para o simulador de empresas. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que a empresa vende principalmente? | Serviços em geral |
| Quanto a empresa fatura por ano? | R$ 6.000.000,00 |

![Cenário 17: o que a Continha mostra e o que ela preenche](imagens/cenarios/17.jpg)

## 18

> Tenho uma loja de materiais de construção no Simples em Salvador, vendo 120 mil por mês. Quanto vou pagar depois da reforma?

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Comparativo (hoje e depois da reforma) |
| Depois | "Depois da reforma" leva ao comparativo, que mostra hoje e 2033. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que você vende? | Venda de mercadorias em geral |
| Quanto você fatura por mês? | R$ 120.000,00 |
| Em que estado fica a empresa? | Bahia |
| Em que município? | Salvador |
| Como sua empresa paga impostos hoje? | Simples Nacional |

![Cenário 18: o que a Continha mostra e o que ela preenche](imagens/cenarios/18.jpg)

## 19

> Vendo peças de carro, 50 mil por mês, como fica hoje e em 2033?

| | |
| --- | --- |
| Começa em | Página inicial |
| A Continha pergunta | O que é “50 mil”? → **faturamento** |
| Vai para | Comparativo (hoje e depois da reforma) |
| Depois | O valor está numa parte da frase sem "vendo" ou "faturo", então a Continha pergunta o que ele é; depois, o comparativo. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| O que você vende? | Venda de mercadorias em geral |
| Quanto você fatura por mês? | R$ 50.000,00 |

![Cenário 19: o que a Continha mostra e o que ela preenche](imagens/cenarios/19.jpg)

## 20

> Quanto de imposto tem num notebook de 5 mil reais?

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Calculadora de itens da nota |
| Depois | Um produto vai para a calculadora de itens, que já abre buscando "notebook" nos códigos oficiais. |

![Cenário 20: o que a Continha mostra e o que ela preenche](imagens/cenarios/20.jpg)

## 21

> Faturo 20 mil por mês, uns 500 mil por ano

| | |
| --- | --- |
| Começa em | Página inicial |
| A Continha pergunta | A frase dá dois valores diferentes para “Quanto você fatura por mês?”. Qual está certo? → **20 mil (R$ 240.000,00 por ano)** |
| Vai para | Simulador PME (pequena empresa e MEI) |
| Depois | Dois valores que não batem (R$ 240.000 ou R$ 500.000 por ano): a Continha pergunta qual está certo antes de preencher. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| Quanto você fatura por mês? | R$ 20.000,00 |

![Cenário 21: o que a Continha mostra e o que ela preenche](imagens/cenarios/21.jpg)

## 22

> Crio cavalos de raça e faturo 40 mil por mês

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | Simulador PME (pequena empresa e MEI) |
| Depois | A atividade não está na lista de palavras: o faturamento fica, e o simulador pergunta o perfil. |

| Pergunta do simulador | Preenchido |
| --- | --- |
| Quanto você fatura por mês? | R$ 40.000,00 |

![Cenário 22: o que a Continha mostra e o que ela preenche](imagens/cenarios/22.jpg)

## 23

> Tenho um negócio e quero pagar menos

| | |
| --- | --- |
| Começa em | Página inicial |
| Vai para | "Não entendi" e a triagem |
| Depois | "Não entendi", com a primeira pergunta da triagem e o "Avise a gente". |

![Cenário 23: o que a Continha mostra e o que ela preenche](imagens/cenarios/23.jpg)

## 24

> Na verdade faturo 25 mil

| | |
| --- | --- |
| Começa em | `/simulador-pme`, com o formulário já preenchido |
| A Continha pergunta | “25 mil” é por mês ou por ano? → **por mês** |
| Vai para | Simulador PME (pequena empresa e MEI) |
| Depois | No formulário já aberto, o recibo mostra R$ 10.000,00 → R$ 25.000,00 e as outras respostas ficam. |

| Pergunta do simulador | Antes | Preenchido |
| --- | --- | --- |
| Quanto você fatura por mês? | R$ 10.000,00 | R$ 25.000,00 |

![Cenário 24: o que a Continha mostra e o que ela preenche](imagens/cenarios/24.jpg)
