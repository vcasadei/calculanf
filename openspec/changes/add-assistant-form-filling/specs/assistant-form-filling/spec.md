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
The recognizer SHALL read amounts in the forms people write them, digits or words up to millions, and tie each one to its period and to what it measures (revenue, pró-labore, salaries, purchases, other costs, profit or margin, past losses). Amounts MUST be kept as exact decimals. A conversion to the period a field asks, or from a percentage, MUST be shown on the receipt with its arithmetic; no other calculation SHALL be done.

#### Scenario: Amount forms
- **AS A** visitor
- **WHEN** they write "20 mil", "20k", "20 mil reais", "R$ 20.000", "R$ 20.000,00", "20.000", "1,2 milhão", "1.2 mi", "vinte mil" or "um milhão e meio"
- **THEN** each yields the same exact amount as the digits

#### Scenario: Periods and measures
- **AS A** visitor
- **WHEN** they write "por mês", "mensal", "por ano", "no ano", "anual" or "nos últimos 12 meses" next to "faturo", "vendo", "gero de nota", "pró-labore", "folha", "salários", "compro", "lucro", "margem de 30%" or "prejuízo"
- **THEN** the amount is tied to that period and to that field

#### Scenario: Margin into profit
- **AS A** visitor
- **WHEN** they type "faturamento de 8 milhões por ano e margem de 30%"
- **THEN** the receipt shows "Lucro por ano: R$ 2.400.000 (30% de R$ 8.000.000)"

#### Scenario: Monthly amount into a yearly field
- **AS A** visitor
- **WHEN** they type "vendo 300 mil por mês, é melhor Presumido ou Real?"
- **THEN** the receipt shows "Faturamento por ano: R$ 3.600.000 (300 mil por mês × 12)"

#### Scenario: Amount with no period
- **AS A** visitor
- **WHEN** they type "faturo 20 mil" with no period
- **THEN** Continha asks "Esse valor é por mês ou por ano?" before filling

### Requirement: Business, regime and place
The recognizer SHALL map the description of the business to the PME profiles and professions, and the activities of the company simulator and the comparison, only through a word list the owner reviewed (`revisado: true`); entries in review MUST NOT ship. The kind of Simples revenue is left to the comparison's own question, which lists the official table. It SHALL also recognize the current regime, a new company, the kind of clients, and the state and city from the official municipality list.

#### Scenario: Regime, new company and clients
- **AS A** visitor
- **WHEN** they write "sou MEI", "pelo Simples", "no Presumido", "Lucro Real", "vou abrir", "só atendo empresas" or "vendo para consumidor final"
- **THEN** the matching answer of the simulator's regime, new-company or clients question is filled

#### Scenario: Places
- **AS A** visitor
- **WHEN** they write "Belo Horizonte", "BH", "Floripa" or "Goiania" without the accent
- **THEN** the state and the city are filled from the official list

#### Scenario: Abbreviation of a state
- **AS A** visitor
- **WHEN** they write only "SP" or "RJ"
- **THEN** only the state is filled; the city is filled only when named

#### Scenario: Business found in the list
- **AS A** visitor
- **WHEN** they type "consultoria de desenvolvimento de software"
- **THEN** the receipt shows "Perfil: PJ de tecnologia", with the words "consultoria de desenvolvimento de software" as its origin

#### Scenario: Business not in the list
- **AS A** visitor
- **WHEN** they describe a business no reviewed entry matches ("crio cavalos de raça")
- **THEN** Continha keeps the other values and asks the simulator's own profile or activity question

### Requirement: Choosing the simulator
From what was recognized, Continha SHALL choose the simulator: the company one when the sentence compares Presumido and Real or the revenue is above R$ 4,8 milhões a year; the PME one for pró-labore, "levar para casa", "pagar menos imposto", or a revenue up to that or not said; the comparison for before and after the reform; the item calculator for a product's tax. A regime named only as the current one MUST NOT choose. When two simulators fit, Continha MUST ask, naming both.

#### Scenario: Pró-labore question
- **AS A** visitor
- **WHEN** they type "qual o melhor pró-labore para levar mais para casa?" with a revenue of 20 mil por mês
- **THEN** Continha chooses the PME simulator

#### Scenario: Before and after the reform
- **AS A** visitor
- **WHEN** they type "quanto vou pagar depois da reforma?" with their sales
- **THEN** Continha chooses the comparison

#### Scenario: Current regime only
- **AS A** visitor
- **WHEN** they type "dentista no Lucro Presumido com faturamento de 1,2 milhão por ano"
- **THEN** Continha chooses the PME simulator and fills "Como sua empresa paga impostos hoje?" with Lucro Presumido

#### Scenario: Two simulators fit
- **AS A** visitor
- **WHEN** they ask "é melhor Presumido ou Real?" and also about the best pró-labore, with a revenue up to R$ 4,8 milhões a year
- **THEN** Continha asks whether they want the PME or the company simulator, naming both

#### Scenario: Revenue above the Simples limit
- **AS A** visitor
- **WHEN** they type "sou PJ de TI e faturo 6 milhões por ano, como pago menos?"
- **THEN** Continha chooses the company simulator and says why ("acima de R$ 4,8 milhões por ano, o Simples não vale")

#### Scenario: A product
- **AS A** visitor
- **WHEN** they type "quanto de imposto tem num notebook de 5 mil reais?"
- **THEN** Continha opens the item calculator with "notebook" in the product search and says she does not fill the item values yet

### Requirement: The "Entendi" receipt
Before filling, Continha SHALL print an "Entendi" receipt naming the chosen simulator and, for each field, its label as the simulator shows it, the value, the words of the sentence it came from and any conversion. The visitor SHALL be able to change or drop any line, and nothing MUST be filled until they press "Preencher".

#### Scenario: Receipt lines
- **AS A** visitor
- **WHEN** they type "sou programador, faturo 15k por mês, moro em Floripa"
- **THEN** the receipt lists "Perfil: PJ de tecnologia" (from "programador"), "Quanto você fatura por mês?: R$ 15.000" (from "15k por mês") and "Estado: SC; Município: Florianópolis" (from "Floripa")

#### Scenario: Visitor fixes a line
- **AS A** visitor
- **WHEN** they change a value on the receipt and press "Preencher"
- **THEN** the simulator receives the changed value

#### Scenario: Visitor gives up
- **AS A** visitor
- **WHEN** they close the receipt
- **THEN** no form is changed

### Requirement: Filling the form
On "Preencher", Continha SHALL fill the open form when it is the chosen simulator, and otherwise open the chosen simulator already filled in through the URL fragment, as the triage does. On a form that has answers, the receipt MUST mark each change with the old and new value, and answers the sentence does not mention MUST stay. Missing questions SHALL be asked one at a time in assistant mode. The result MUST come from the engine; Continha MUST NOT state any tax amount or recommendation herself.

#### Scenario: From the home page
- **AS A** visitor on the home page
- **WHEN** they confirm a receipt for the PME simulator
- **THEN** the PME simulator opens with those answers filled in

#### Scenario: Correcting an open form
- **AS A** visitor on the PME simulator with "Quanto você fatura por mês?" at R$ 10.000
- **WHEN** they type "na verdade faturo 25 mil" and confirm
- **THEN** the receipt shows "R$ 10.000 → R$ 25.000", the field changes and every other answer stays

#### Scenario: Missing answers
- **AS A** visitor whose sentence gave only the profile and the revenue
- **WHEN** they press "Preencher"
- **THEN** the simulator opens in assistant mode at the first question still unanswered

### Requirement: Never guessing
Continha MUST ask instead of choosing when two values for one field disagree, when a place, business or period is ambiguous, and when nothing is recognized; with nothing recognized she SHALL say "Não entendi" and offer the triage's first question. Values outside a simulator's limits SHALL get that simulator's own message.

#### Scenario: Out of range
- **AS A** visitor
- **WHEN** their sentence gives a revenue of 90 milhões por ano for the company simulator
- **THEN** the simulator's own message says that only the Lucro Real applies

#### Scenario: Conflicting values
- **AS A** visitor
- **WHEN** they type "faturo 20 mil por mês, uns 500 mil por ano"
- **THEN** Continha asks which one is right, showing "R$ 240.000 por ano" and "R$ 500.000 por ano", and fills nothing until answered

#### Scenario: Nothing recognized
- **AS A** visitor
- **WHEN** they type "tenho um negócio e quero pagar menos"
- **THEN** Continha says "Não entendi" and asks the triage's first question

### Requirement: The sentence stays in the browser
The visitor's sentence MUST stay in the page's memory only: it MUST NOT be stored in local storage or cookies, put in the URL, sent to any server or counted by the usage analytics. Only the confirmed answers MAY go into the URL fragment, as the triage does, and leaving the page SHALL clear the sentence and the receipt. The one exception: the "Avise a gente" of "Não entendi" MAY put the sentence in the error report, which shows it and sends only when the visitor presses send.

#### Scenario: Reporting a sentence not understood
- **AS A** visitor who got "Não entendi"
- **WHEN** they press "Avise a gente"
- **THEN** the error report opens with the sentence in its text, editable, and nothing is sent until they press send

#### Scenario: Leaving the page
- **AS A** visitor with a receipt open
- **WHEN** they leave the page and come back
- **THEN** neither the sentence nor the receipt is there

#### Scenario: Opening another simulator
- **AS A** visitor who confirmed a receipt on the home page
- **WHEN** the simulator opens
- **THEN** its URL holds only the encoded answers, never the sentence's words

### Requirement: Scenario corpus
The repository SHALL keep a corpus of at least 300 sentences with the fields each must yield, covering the four calculators, the six profiles, the regimes, every amount form and period, places, conflicts, ambiguity and sentences with nothing to recognize. The unit tests MUST check every sentence. Sentences drafted with the local model during development MUST be checked line by line before entering it, and no model SHALL run in production.

#### Scenario: Corpus coverage
- **AS A** developer
- **WHEN** the corpus test runs
- **THEN** it fails if any calculator, profile, regime, amount form or period has no sentence

#### Scenario: A rule change breaks a sentence
- **AS A** developer
- **WHEN** a change to the recognizer makes a corpus sentence yield another field
- **THEN** the unit tests fail naming the sentence, the expected fields and the fields obtained

### Requirement: Scenarios page
`docs/assistente-cenarios.md` SHALL document at least the 24 scenarios below, each with the sentence, the receipt's lines, the simulator filled, what it shows and a screenshot. Each one MUST also be an end-to-end test that types the sentence, checks the receipt, confirms, checks the filled form and takes the screenshot. The page SHALL be linked from the README and from `docs/assistente.md`.

#### Scenario: Documented scenario 1
- **AS A** visitor
- **WHEN** they type "Sou PJ numa consultoria de desenvolvimento de software, gero 20 mil de nota por mês. Qual o melhor pró-labore para pagar menos imposto e levar mais para casa?"
- **THEN** PME · PJ de tecnologia · faturamento R$ 20.000 por mês

#### Scenario: Documented scenario 2
- **AS A** visitor
- **WHEN** they type "Sou programador, faturo 15k por mês, moro em Floripa"
- **THEN** PME · tecnologia · R$ 15.000 · SC, Florianópolis

#### Scenario: Documented scenario 3
- **AS A** visitor
- **WHEN** they type "Sou médica, atendo em consultório em Belo Horizonte e faturo 40 mil por mês pelo Simples"
- **THEN** PME · saúde · R$ 40.000 · Simples · MG, Belo Horizonte

#### Scenario: Documented scenario 4
- **AS A** visitor
- **WHEN** they type "Sou advogado, o escritório fatura 600 mil por ano"
- **THEN** PME · advocacia · últimos 12 meses R$ 600.000 · por mês R$ 50.000 (600 mil ÷ 12)

#### Scenario: Documented scenario 5
- **AS A** visitor
- **WHEN** they type "Sou contador, tiro 8 mil de pró-labore e a empresa fatura 30 mil por mês"
- **THEN** PME · contabilidade · pró-labore R$ 8.000 · R$ 30.000

#### Scenario: Documented scenario 6
- **AS A** visitor
- **WHEN** they type "Sou MEI, vendo bolos e faturo uns 6 mil por mês"
- **THEN** PME · MEI · mercadorias · R$ 6.000

#### Scenario: Documented scenario 7
- **AS A** visitor
- **WHEN** they type "Quero abrir um MEI de manutenção de computadores, vou faturar 5 mil por mês"
- **THEN** PME · MEI · serviços · R$ 5.000

#### Scenario: Documented scenario 8
- **AS A** visitor
- **WHEN** they type "Loja de roupas em Curitiba, vendo 80 mil por mês, compro 45 mil de mercadoria e pago 12 mil de salários"
- **THEN** PME · comércio · R$ 80.000 · compras R$ 45.000 · salários R$ 12.000 · PR, Curitiba

#### Scenario: Documented scenario 9
- **AS A** visitor
- **WHEN** they type "Sou designer freelancer, faturo vinte mil por mês e só atendo empresas"
- **THEN** PME · tecnologia · R$ 20.000 · clientes: quase tudo de empresas

#### Scenario: Documented scenario 10
- **AS A** visitor
- **WHEN** they type "Dentista no Lucro Presumido com faturamento de 1,2 milhão por ano"
- **THEN** PME (Presumido is the current regime) · saúde · Presumido · últimos 12 meses R$ 1.200.000 · por mês R$ 100.000 (1,2 milhão ÷ 12)

#### Scenario: Documented scenario 11
- **AS A** visitor
- **WHEN** they type "Vendo 300 mil por mês, é melhor ser Lucro Presumido ou Real?"
- **THEN** Company · R$ 3.600.000 por ano (300 mil × 12) · asks the activity

#### Scenario: Documented scenario 12
- **AS A** visitor
- **WHEN** they type "Fábrica de móveis, fatura 12 milhões por ano, lucro de 1,5 milhão e compras de 6 milhões"
- **THEN** Company · mercadorias · R$ 12.000.000 · lucro R$ 1.500.000 · compras R$ 6.000.000

#### Scenario: Documented scenario 13
- **AS A** visitor
- **WHEN** they type "Empresa de software com faturamento de 8 milhões por ano e margem de 30%"
- **THEN** Company · serviços · R$ 8.000.000 · lucro R$ 2.400.000 (30% de 8 milhões)

#### Scenario: Documented scenario 14
- **AS A** visitor
- **WHEN** they type "Distribuidora em Goiânia no Presumido, faturamento anual de R$ 20.000.000 e folha de 1,8 milhão"
- **THEN** Company · mercadorias · Presumido · R$ 20.000.000 · salários R$ 1.800.000 · GO, Goiânia

#### Scenario: Documented scenario 15
- **AS A** visitor
- **WHEN** they type "Temos prejuízo de 500 mil do ano passado e faturamos 6 milhões no ano, vale migrar para o Real?"
- **THEN** Company · R$ 6.000.000 · prejuízo R$ 500.000

#### Scenario: Documented scenario 16
- **AS A** visitor
- **WHEN** they type "Construtora em Recife que fatura 90 milhões por ano"
- **THEN** Company · R$ 90.000.000 · PE, Recife · the simulator's message that only the Real applies

#### Scenario: Documented scenario 17
- **AS A** visitor
- **WHEN** they type "Sou PJ de TI e faturo 6 milhões por ano, como pago menos?"
- **THEN** Company (above R$ 4,8 milhões) · serviços · R$ 6.000.000

#### Scenario: Documented scenario 18
- **AS A** visitor
- **WHEN** they type "Tenho uma loja de materiais de construção no Simples em Salvador, vendo 120 mil por mês. Quanto vou pagar depois da reforma?"
- **THEN** Comparison · mercadorias · Simples · R$ 120.000 · BA, Salvador

#### Scenario: Documented scenario 19
- **AS A** visitor
- **WHEN** they type "Vendo peças de carro, 50 mil por mês, como fica hoje e em 2033?"
- **THEN** Comparison · mercadorias · R$ 50.000

#### Scenario: Documented scenario 20
- **AS A** visitor
- **WHEN** they type "Quanto de imposto tem num notebook de 5 mil reais?"
- **THEN** Item calculator · search "notebook"

#### Scenario: Documented scenario 21
- **AS A** visitor
- **WHEN** they type "Faturo 20 mil por mês, uns 500 mil por ano"
- **THEN** Asks which is right (R$ 240.000 or R$ 500.000 por ano)

#### Scenario: Documented scenario 22
- **AS A** visitor
- **WHEN** they type "Crio cavalos de raça e faturo 40 mil por mês"
- **THEN** Keeps R$ 40.000 and asks the profile

#### Scenario: Documented scenario 23
- **AS A** visitor
- **WHEN** they type "Tenho um negócio e quero pagar menos"
- **THEN** "Não entendi" and the triage's first question

#### Scenario: Documented scenario 24
- **AS A** visitor on the PME simulator with R$ 10.000 filled
- **WHEN** they type "Na verdade faturo 25 mil"
- **THEN** Receipt marks R$ 10.000 → R$ 25.000; other answers stay

#### Scenario: A scenario's screenshot is out of date
- **AS A** developer
- **WHEN** a change alters what Continha shows for a documented scenario
- **THEN** its end-to-end test fails until the expected receipt is updated, and the screenshot is retaken by the same test
