# Spec Delta

## Purpose

Continha turns a visitor's description of their situation, in their own words, into the answers of the right simulator. She shows what she understood and where each value came from, and fills the form only after the visitor confirms. The answer itself always comes from the official engine.

## ADDED Requirements

### Requirement: Questions and scenarios share one input
Continha's input, in the floating panel and on `/assistente`, SHALL accept both questions and scenarios. A sentence with at least one amount, or with a description of the visitor's business or regime, MUST be handled as a scenario. Any other sentence SHALL be searched in the reviewed base as today. The home page and every simulator SHALL offer the suggestion "Descreva sua empresa em uma frase".

#### Scenario: A scenario
- **AS A** visitor
- **WHEN** they type "sou programador e faturo 15 mil por mês"
- **THEN** Continha answers with the "Entendi" receipt, not with a base entry

#### Scenario: A question
- **AS A** visitor
- **WHEN** they type "o que é fator R?"
- **THEN** Continha answers with the reviewed base entry and its source, as today

### Requirement: Amounts and periods
The recognizer SHALL read amounts in the forms people write them:
- "20 mil", "20k", "20 mil reais", "R$ 20.000", "R$ 20.000,00", "20.000";
- "1,2 milhão", "1.2 mi", "1,5 mi";
- in words, the common forms up to millions ("vinte mil", "um milhão e meio").

It SHALL tie each amount to its period ("por mês", "mensal", "por ano", "no ano", "anual", "nos últimos 12 meses") and to what it measures:
- revenue ("faturo", "vendo", "gero de nota");
- pró-labore, salaries ("folha", "salários"), purchases ("compro", "compras"), other costs;
- profit ("lucro", "margem de 30%") and past losses ("prejuízo").

Amounts MUST be kept as exact decimals.

When a field asks for another period, or for an amount the sentence gives as a percentage, the receipt MUST show the arithmetic it did ("300 mil por mês × 12 = R$ 3.600.000 por ano"; "30% de R$ 8.000.000 = R$ 2.400.000"). It MUST NOT do any other calculation.

#### Scenario: Monthly amount into a yearly field
- **AS A** visitor
- **WHEN** they type "vendo 300 mil por mês, é melhor Presumido ou Real?"
- **THEN** the receipt shows "Faturamento por ano: R$ 3.600.000 (300 mil por mês × 12)"

#### Scenario: Amount with no period
- **AS A** visitor
- **WHEN** they type "faturo 20 mil" with no period
- **THEN** Continha asks "Esse valor é por mês ou por ano?" before filling

### Requirement: Business, regime and place
The recognizer SHALL map the description of the business to:
- the PME simulator's profiles (tech, MEI, health, regulated professions, commerce, other services) and professions;
- the activities of the company simulator and the comparison;
- the official Simples activity list.

It SHALL do it only through a word list reviewed by the owner (`revisado: true`). Entries still in review MUST NOT ship.

It SHALL also recognize:
- the current regime: MEI, Simples, Presumido, Real;
- whether the company is new ("vou abrir", "empresa nova");
- clients: "só atendo empresas", "vendo para consumidor final";
- state and city, from the official municipality list, with or without accents and abbreviations ("BH", "Floripa"). An abbreviation that is also a state ("SP", "RJ") MUST fill only the state; the city is filled only when named.

#### Scenario: Business found in the list
- **AS A** visitor
- **WHEN** they type "consultoria de desenvolvimento de software"
- **THEN** the receipt shows "Perfil: PJ de tecnologia", with the words "consultoria de desenvolvimento de software" as its origin

#### Scenario: Business not in the list
- **AS A** visitor
- **WHEN** they describe a business no reviewed entry matches ("crio cavalos de raça")
- **THEN** Continha keeps the other values and asks the simulator's own profile or activity question

### Requirement: Choosing the simulator
From what was recognized, Continha SHALL choose the simulator:

| What the sentence says | Simulator |
| --- | --- |
| Presumido or Real named, or revenue above R$ 4,8 milhões a year | Company |
| Pró-labore, "levar para casa", "pagar menos imposto", or revenue up to R$ 4,8 milhões a year or not said | PME |
| "hoje e depois da reforma", "quanto vou pagar a mais", or a year of the transition | Comparison |
| A product's tax ("quanto de imposto tem num notebook") | Item calculator, opened with the search filled |

When the rules point to two simulators, Continha MUST ask which one, naming both.

#### Scenario: Revenue above the Simples limit
- **AS A** visitor
- **WHEN** they type "sou PJ de TI e faturo 6 milhões por ano, como pago menos?"
- **THEN** Continha chooses the company simulator and says why ("acima de R$ 4,8 milhões por ano, o Simples não vale")

#### Scenario: A product
- **AS A** visitor
- **WHEN** they type "quanto de imposto tem num notebook de 5 mil reais?"
- **THEN** Continha opens the item calculator with "notebook" in the product search and says she does not fill the item values yet

### Requirement: The "Entendi" receipt
Before filling, Continha SHALL print an "Entendi" receipt with:
- the chosen simulator;
- one line per field: the field's label as the simulator shows it, the value, and the words of the sentence it came from;
- the arithmetic of any conversion.

The visitor SHALL be able to change or drop any line. Nothing is filled until they press "Preencher".

#### Scenario: Visitor fixes a line
- **AS A** visitor
- **WHEN** they change a value on the receipt and press "Preencher"
- **THEN** the simulator receives the changed value

#### Scenario: Visitor gives up
- **AS A** visitor
- **WHEN** they close the receipt
- **THEN** no form is changed

### Requirement: Filling the form
On "Preencher", Continha SHALL fill the form in one of two ways:
- the open form, when the visitor is on the chosen simulator, using the page context it already receives;
- otherwise, by opening the chosen simulator already filled in, through the URL fragment, as the triage does.

On a form that already has answers:
- the receipt MUST mark each line that changes an answer, showing the old and the new value;
- answers the sentence does not mention MUST stay.

Questions the simulator still needs SHALL be asked one at a time, in the assistant mode, with their "Não sei" paths. The result MUST come from the simulator's engine, with its sources and steps. Continha MUST NOT state any tax amount or recommendation herself.

#### Scenario: Correcting an open form
- **AS A** visitor on the PME simulator with "Quanto você fatura por mês?" at R$ 10.000
- **WHEN** they type "na verdade faturo 25 mil" and confirm
- **THEN** the receipt shows "R$ 10.000 → R$ 25.000", the field changes and every other answer stays

#### Scenario: Missing answers
- **AS A** visitor whose sentence gave only the profile and the revenue
- **WHEN** they press "Preencher"
- **THEN** the simulator opens in assistant mode at the first question still unanswered

### Requirement: Never guessing
Continha MUST ask instead of choosing whenever:
- the sentence gives two values for the same field that do not agree ("20 mil por mês, uns 500 mil por ano");
- a place, business or period is ambiguous;
- nothing is recognized.

Values outside a simulator's limits SHALL get that simulator's own message. With nothing recognized, Continha SHALL say "Não entendi" and offer the first question of the triage.

#### Scenario: Conflicting values
- **AS A** visitor
- **WHEN** they type "faturo 20 mil por mês, uns 500 mil por ano"
- **THEN** Continha asks which one is right, showing "R$ 240.000 por ano" and "R$ 500.000 por ano", and fills nothing until answered

#### Scenario: Nothing recognized
- **AS A** visitor
- **WHEN** they type "tenho um negócio e quero pagar menos"
- **THEN** Continha says "Não entendi" and asks the triage's first question

### Requirement: The sentence stays in the browser
The visitor's sentence MUST stay in the page's memory only. It MUST NOT be:
- stored in local storage or cookies;
- put in the URL;
- sent to any server;
- counted by the usage analytics.

Only the confirmed answers MAY go into the URL fragment, as the triage does today. Leaving the page SHALL clear the sentence and the receipt.

#### Scenario: Opening another simulator
- **AS A** visitor who confirmed a receipt on the home page
- **WHEN** the simulator opens
- **THEN** its URL holds only the encoded answers, never the sentence's words

### Requirement: Scenario corpus
The repository SHALL keep a corpus of at least 300 sentences with the fields each must yield. It SHALL cover:
- the four calculators, the six profiles and the regimes;
- every amount form and period;
- places, conflicts, ambiguity and sentences with nothing to recognize.

The unit tests MUST check every sentence, and the CI MUST fail when one yields different fields. Sentences drafted with the local model during development MUST be checked line by line before entering the corpus. No model SHALL run in production.

#### Scenario: A rule change breaks a sentence
- **AS A** developer
- **WHEN** a change to the recognizer makes a corpus sentence yield another field
- **THEN** the unit tests fail naming the sentence, the expected fields and the fields obtained

### Requirement: Scenarios page
`docs/assistente-cenarios.md` SHALL document at least the 24 scenarios below. For each one it SHALL show:
- the sentence;
- the receipt's lines;
- the simulator filled;
- what it shows;
- a screenshot.

Each scenario MUST also be an end-to-end test that types the sentence, checks the receipt, confirms, checks the filled form and takes the screenshot, so the page cannot drift from the site. The page SHALL be linked from the README and from `docs/assistente.md`.

| # | Sentence | Expected |
| --- | --- | --- |
| 1 | Sou PJ numa consultoria de desenvolvimento de software, gero 20 mil de nota por mês. Qual o melhor pró-labore para pagar menos imposto e levar mais para casa? | PME · PJ de tecnologia · faturamento R$ 20.000 por mês |
| 2 | Sou programador, faturo 15k por mês, moro em Floripa | PME · tecnologia · R$ 15.000 · SC, Florianópolis |
| 3 | Sou médica, atendo em consultório em Belo Horizonte e faturo 40 mil por mês pelo Simples | PME · saúde · R$ 40.000 · Simples · MG, Belo Horizonte |
| 4 | Sou advogado, o escritório fatura 600 mil por ano | PME · advocacia · últimos 12 meses R$ 600.000 · por mês R$ 50.000 (600 mil ÷ 12) |
| 5 | Sou contador, tiro 8 mil de pró-labore e a empresa fatura 30 mil por mês | PME · contabilidade · pró-labore R$ 8.000 · R$ 30.000 |
| 6 | Sou MEI, vendo bolos e faturo uns 6 mil por mês | PME · MEI · mercadorias · R$ 6.000 |
| 7 | Quero abrir um MEI de manutenção de computadores, vou faturar 5 mil por mês | PME · MEI · serviços · R$ 5.000 |
| 8 | Loja de roupas em Curitiba, vendo 80 mil por mês, compro 45 mil de mercadoria e pago 12 mil de salários | PME · comércio · R$ 80.000 · compras R$ 45.000 · salários R$ 12.000 · PR, Curitiba |
| 9 | Sou designer freelancer, faturo vinte mil por mês e só atendo empresas | PME · tecnologia · R$ 20.000 · clientes: quase tudo de empresas |
| 10 | Dentista no Lucro Presumido com faturamento de 1,2 milhão por ano | PME · saúde · Presumido · últimos 12 meses R$ 1.200.000 · por mês R$ 100.000 (1,2 milhão ÷ 12) |
| 11 | Vendo 300 mil por mês, é melhor ser Lucro Presumido ou Real? | Company · R$ 3.600.000 por ano (300 mil × 12) · asks the activity |
| 12 | Fábrica de móveis, fatura 12 milhões por ano, lucro de 1,5 milhão e compras de 6 milhões | Company · mercadorias · R$ 12.000.000 · lucro R$ 1.500.000 · compras R$ 6.000.000 |
| 13 | Empresa de software com faturamento de 8 milhões por ano e margem de 30% | Company · serviços · R$ 8.000.000 · lucro R$ 2.400.000 (30% de 8 milhões) |
| 14 | Distribuidora em Goiânia no Presumido, faturamento anual de R$ 20.000.000 e folha de 1,8 milhão | Company · mercadorias · Presumido · R$ 20.000.000 · salários R$ 1.800.000 · GO, Goiânia |
| 15 | Temos prejuízo de 500 mil do ano passado e faturamos 6 milhões no ano, vale migrar para o Real? | Company · R$ 6.000.000 · prejuízo R$ 500.000 |
| 16 | Construtora em Recife que fatura 90 milhões por ano | Company · R$ 90.000.000 · PE, Recife · the simulator's message that only the Real applies |
| 17 | Sou PJ de TI e faturo 6 milhões por ano, como pago menos? | Company (above R$ 4,8 milhões) · serviços · R$ 6.000.000 |
| 18 | Tenho uma loja de materiais de construção no Simples em Salvador, vendo 120 mil por mês. Quanto vou pagar depois da reforma? | Comparison · mercadorias · Simples · R$ 120.000 · BA, Salvador |
| 19 | Vendo peças de carro, 50 mil por mês, como fica hoje e em 2033? | Comparison · mercadorias · R$ 50.000 |
| 20 | Quanto de imposto tem num notebook de 5 mil reais? | Item calculator · search "notebook" |
| 21 | Faturo 20 mil por mês, uns 500 mil por ano | Asks which is right (R$ 240.000 or R$ 500.000 por ano) |
| 22 | Crio cavalos de raça e faturo 40 mil por mês | Keeps R$ 40.000 and asks the profile |
| 23 | Tenho um negócio e quero pagar menos | "Não entendi" and the triage's first question |
| 24 | (On the PME simulator with R$ 10.000) Na verdade faturo 25 mil | Receipt marks R$ 10.000 → R$ 25.000; other answers stay |

#### Scenario: A scenario's screenshot is out of date
- **AS A** developer
- **WHEN** a change alters what Continha shows for a documented scenario
- **THEN** its end-to-end test fails until the expected receipt is updated, and the screenshot is retaken by the same test
