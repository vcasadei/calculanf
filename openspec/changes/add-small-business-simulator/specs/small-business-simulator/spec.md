# Spec Delta

## Purpose

Tells a MEI, small business or self-employed professional which way of paying taxes costs them less, by comparing every option they are eligible for, counting all relevant taxes, today and through the reform's transition.

## ADDED Requirements

### Requirement: Options compared
The simulator SHALL calculate, for the visitor's situation and a chosen year, the total tax of each option they are eligible for: MEI, Simples Nacional with IBS/CBS inside the DAS, Simples Nacional with IBS/CBS outside the DAS (only for years from 2027), and Lucro Presumido. The total of each option MUST include the consumption taxes in force that year, IRPJ, CSLL, INSS on payroll and pró-labore, and the owner's personal taxes from the owner-income capability.

#### Scenario: Tech PJ in 2027
- **AS A** software developer with R$ 20.000,00 of monthly revenue, all from companies
- **WHEN** they run the simulator for 2027
- **THEN** they see the monthly and yearly total of Simples with IBS/CBS inside, Simples with IBS/CBS outside and Lucro Presumido, each split by tax
- **AND** each total includes the owner's INSS and income tax on the best pró-labore for that option

#### Scenario: Year 2026
- **AS A** visitor simulating 2026
- **WHEN** the result appears
- **THEN** the "IBS/CBS outside the DAS" option is not offered and the result explains it starts in 2027

### Requirement: Eligibility explained
The simulator MUST exclude every option the visitor is not eligible for (for example revenue above the MEI or Simples Nacional limits, or an activity not allowed in MEI) and MUST say, for each excluded option, why it was excluded.

#### Scenario: Revenue above MEI limit
- **AS A** visitor whose yearly revenue exceeds the MEI limit in force
- **WHEN** the result appears
- **THEN** MEI is listed as not available with the reason "faturamento acima do limite do MEI" and the limit

#### Scenario: No eligible option
- **AS A** visitor whose revenue exceeds every limit covered by this simulator
- **WHEN** the result appears
- **THEN** the simulator explains that their case needs the company simulator and links to it

### Requirement: Recommendation
The result SHALL start with the cheapest eligible option, stated in one plain sentence with how much less it costs per month and per year than the second cheapest and than the visitor's current option when known, followed by the ranking of all eligible options.

#### Scenario: Clear winner
- **AS A** visitor
- **WHEN** the result appears
- **THEN** the first sentence reads like "Para você, a opção mais barata é Simples Nacional com IBS/CBS por fora: R$ 410,00 a menos por mês que a sua opção atual"

#### Scenario: Tie within a small margin
- **AS A** visitor whose two cheapest options differ by less than 1% of the total
- **WHEN** the result appears
- **THEN** the result says the options cost practically the same and points to the non-tax factors listed in the help (bookkeeping cost, obligations)

### Requirement: Fixed ISS for professional societies
For a professional society (médicos, advogados, contadores and the other professions the law lists) in Lucro Presumido, the simulator SHALL calculate ISS as the fixed annual amount per qualified professional set by the municipality (Decreto-Lei 406/1968, art. 9, §§ 1 and 3), asking the number of professionals and the amount, instead of a rate on revenue; the result SHALL say that the regime depends on the municipality accepting the society, and it applies only while ISS exists (until 2032).

#### Scenario: Medical society with two doctors
- **AS A** medical society with two doctors in Lucro Presumido
- **WHEN** they enter the fixed ISS amount of their municipality
- **THEN** ISS is that amount times two, shown as a step with the legal basis, instead of a percentage of revenue

### Requirement: Business-customer share
The simulator SHALL ask what share of revenue comes from companies that can take tax credits (choices such as "quase tudo para empresas", "metade", "quase tudo para pessoas" or an exact percentage) and MUST use it to show the credit those customers can recover under each option and how that affects the visitor's competitiveness.

#### Scenario: Mostly consumers
- **AS A** visitor who sells almost only to consumers
- **WHEN** the result appears
- **THEN** it explains that paying IBS/CBS outside the DAS brings no credit advantage to their customers

### Requirement: Transition view
The result SHALL show the ranking for each year from 2026 to 2033 using the transition schedule, highlighting the years in which the cheapest option changes.

#### Scenario: Best option changes over time
- **AS A** visitor for whom Simples is cheaper until 2028 and Lucro Presumido from 2029
- **WHEN** they open the year-by-year view
- **THEN** 2029 is highlighted as the year the recommendation changes

### Requirement: Profiles drive the questions
The simulator SHALL adapt its questions and defaults to the chosen profile (tech PJ, MEI, doctors and health professionals, other regulated professionals, retail, restaurants, general services), including the activity's Simples annex, whether the fator R applies, and the rate reductions of the new system that apply to that profession.

#### Scenario: Doctor profile
- **AS A** doctor choosing the doctors profile
- **WHEN** the questions appear
- **THEN** the activity, the applicable rate reduction for health services and the fator R question are preset and explained

#### Scenario: Restaurant profile
- **AS A** restaurant owner choosing the restaurant profile
- **WHEN** the result appears
- **THEN** CBS/IBS outside the DAS and in Lucro Presumido use the 40% reduction, business customers get no credit for the meals, and the assumptions say that alcoholic drinks and ready-made items pay the full rate

### Requirement: Deadline to pay CBS/IBS outside the DAS
In 2027 results, the simulator SHALL say, next to the option that pays CBS/IBS outside the DAS and in the shared text, that the choice for the first semester of 2027 ended on 30/10/2026 and that the next one is in March 2027, effective in July.

#### Scenario: Deadline already over
- **AS A** visitor whose cheapest option is Simples with CBS/IBS outside the DAS
- **WHEN** they read the recommendation
- **THEN** the deadline appears right below it, before the amounts

### Requirement: Not advice
The recommendation MUST be presented as a simulation, list the factors it does not consider (such as accounting fees, ancillary obligations, specific municipal regimes) and recommend confirming with an accountant before changing regime.

#### Scenario: Factors not considered
- **AS A** visitor reading the recommendation
- **WHEN** they look below it
- **THEN** they see the list of factors not considered and the recommendation to talk to an accountant
